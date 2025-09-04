// 현재 페이지 조회 데이터 설정
const currentPageName = document.body.dataset.page;

// 전역 변수
let selectedMembers = new Set(); // 선택된 멤버들의 memberSeq 저장
let globalCurrentPage = 1;
let globalPageSize = 10;
let globalFetchMembers = null; // fetchMembers 함수 참조 저장

//////////////////////////////////////////////////////////////////////////////////////////////////////////
// 계정관리 페이지
////////////////////////////////////////////////////////////////////////////////////////////////////////
if (currentPageName === 'account-management') {
    let currentPage = 1;
    let pageSize = 10;
    
    // 전역 변수와 동기화
    globalCurrentPage = currentPage;
    globalPageSize = pageSize;

    function fetchMembers(page) {
        // 전역 변수 업데이트
        globalCurrentPage = page;
        globalPageSize = pageSize;
        currentPage = page;
        
        const searchType = document.getElementById(
            'searchOptionSelectOnAccountBoard').value;
        const searchText = document.getElementById('searchTxt').value.trim();

        let url = `/api/admin/accountBoard/all?page=${page}&size=${pageSize}`;

        if (searchText !== '') {
            url = `/api/admin/accountBoard/search?page=${page}&size=${pageSize}`
                + `&searchType=${encodeURIComponent(searchType)}`
                + `&searchText=${encodeURIComponent(searchText)}`;
        }

        fetch(url)
        .then(response => {
            if (!response.ok) {
                // 에러 응답 처리
                return response.json().then(errorData => {
                    renderNoContentMessage(errorData.msg || "잠시 후 다시 시도해 주세요.");
                    return null;
                });
            }
            return response.json().then(
                data => ({status: response.status, body: data}));
        })
        .then(result => {
            if (!result) {
                return;
            }
            const {status, body} = result;
            // status 200, body 유효
            if (!body.members || body.members.length === 0) {
                renderNoContentMessage(body.msg || "검색 결과가 없습니다.");
                return;
            }
            renderTable(body.members, body.totalCount);

            if (typeof body.totalCount === 'number') {
                updatePagination(currentPage, pageSize, body.totalCount,
                    (p, s) => {
                        currentPage = p;
                        fetchMembers(currentPage);
                    });
            } else {
                clearPagination();
            }
        })
        .catch(error => {
            console.error('회원 정보를 가져오는 중 오류 발생:', error);
            alert('회원 정보를 가져오는 중 오류 발생: ' + error.message);
        });
    }

    function renderNoContentMessage(message) {
        const tbody = document.querySelector('#projTbl tbody');
        tbody.innerHTML = '';
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="7">${message}</td>`;
        tbody.appendChild(row);

        clearPagination();
    }

    function renderTable(members, totalCount) {
        const tbody = document.querySelector('#projTbl tbody');
        tbody.innerHTML = '';

        if (!members || members.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `<td colspan="7">검색 결과가 없습니다.</td>`;
            tbody.appendChild(row);
            clearPagination();
            return;
        }

        members.forEach((member, index) => {
            try {
                const row = document.createElement('tr');
                const rowNumber = (currentPage - 1) * pageSize + index + 1;
                const isSelected = selectedMembers ? selectedMembers.has(member.memberSeq) : false;

            row.innerHTML = `
                <td>
                    <input type="checkbox" class="member-checkbox" 
                           value="${member.memberSeq}" ${isSelected ? 'checked' : ''}>
                </td>
                <td>${rowNumber}</td>
                <td hidden>${member.memberSeq}</td>
                <td>${member.companyName || '회사없음'}</td>
                <td>
                    <a href="javascript:void(0)" 
                       data-comp="${member.companyCode || ''}" 
                       data-acc="${member.staffId || ''}" 
                       data-id="user-name" 
                       data-member-seq="${member.memberSeq}">
                       ${member.name == null ? "이름없음" : member.name}
                    </a>
                </td>
                <td>${member.staffId == null ? member.memberId : member.staffId}</td>
                <td>${mapAuthStatus(member.authStatus)}</td>
                <td>${member.lastLoginDate ? formatDate(member.lastLoginDate)
                : '로그인 기록 없음'}</td>
            `;
                tbody.appendChild(row);
            } catch (error) {
                console.error('Error rendering row:', error, member);
            }
        });
    }

    function mapAuthStatus(authStatus) {
        switch (authStatus) {
            case 'A':
                return '디버거';
            case 'B':
                return '최고관리자';
            case 'C':
                return '전체관리자';
            case 'D':
                return 'SV';
            case 'E':
                return '조사원';
            default:
                return '-';
        }
    }

    function formatDate(dateString) {
        const date = new Date(dateString);
        if (isNaN(date)) {
            return '';
        }
        return date.toISOString().slice(0, 10);
    }

    function updatePagination(currentPage, pageSize, totalCount, loadFunction) {
        const paginationContainer = document.getElementById('pagination');
        paginationContainer.innerHTML = '';

        const ul = document.createElement('ul');
        ul.className = 'pagination pagination-circle mg-b-0';
        paginationContainer.appendChild(ul);

        const totalPages = Math.ceil(totalCount / pageSize);
        const groupSize = 10;

        if (totalPages <= 1) {
            ul.appendChild(createPageItem('1', null, 'active', loadFunction));
            return;
        }

        if (totalPages <= groupSize) {
            ul.appendChild(createPageItem('<<', currentPage > 1 ? 1 : null, '',
                loadFunction));
            ul.appendChild(
                createPageItem('<', currentPage > 1 ? currentPage - 1 : null,
                    '', loadFunction));

            for (let i = 1; i <= totalPages; i++) {
                const extraClass = (i === currentPage) ? 'active' : '';
                ul.appendChild(createPageItem(i, (i === currentPage) ? null : i,
                    extraClass, loadFunction));
            }

            ul.appendChild(createPageItem('>',
                currentPage < totalPages ? currentPage + 1 : null, '',
                loadFunction));
            ul.appendChild(createPageItem('>>',
                currentPage < totalPages ? totalPages : null, '',
                loadFunction));
        } else {
            const currentGroup = Math.floor((currentPage - 1) / groupSize);
            const startPage = currentGroup * groupSize + 1;
            const endPage = Math.min(startPage + groupSize - 1, totalPages);

            const prevGroupPage = (currentGroup > 0) ? (startPage - groupSize)
                : 1;
            ul.appendChild(
                createPageItem('<<', (currentGroup > 0) ? prevGroupPage : 1, '',
                    loadFunction));

            ul.appendChild(
                createPageItem('<', currentPage > 1 ? currentPage - 1 : null,
                    '', loadFunction));

            for (let i = startPage; i <= endPage; i++) {
                const extraClass = (i === currentPage) ? 'active' : '';
                ul.appendChild(createPageItem(i, (i === currentPage) ? null : i,
                    extraClass, loadFunction));
            }

            ul.appendChild(createPageItem('>',
                currentPage < totalPages ? currentPage + 1 : null, '',
                loadFunction));

            const nextGroupPage = (endPage < totalPages) ? (endPage + 1)
                : totalPages;
            ul.appendChild(createPageItem('>>',
                (endPage < totalPages) ? nextGroupPage : totalPages, '',
                loadFunction));
        }
    }

    function createPageItem(text, page, extraClass = '', loadFunction) {
        const li = document.createElement('li');
        li.className = 'page-item ' + extraClass;

        const a = document.createElement('a');
        a.className = 'page-link';
        a.href = 'javascript:void(0)';
        a.textContent = text;

        if (page === null) {
            li.classList.add('disabled');
        } else {
            a.addEventListener('click', () => {
                loadFunction(page, pageSize);
            });
        }

        li.appendChild(a);
        return li;
    }

    function clearPagination() {
        const paginationContainer = document.getElementById('pagination');
        if (paginationContainer) {
            paginationContainer.innerHTML = '';
        }
    }

    document.addEventListener('DOMContentLoaded', async function () {
        const role = await getUserRole();  // 백엔드에서 유저 역할 가져오는 함수라고 가정
        const selectElement = document.getElementById(
            'searchOptionSelectOnAccountBoard');

        const allOptions = [
            {value: '전체', text: '전체'},
            {value: '고객사명', text: '고객사명'},
            {value: '사원명', text: '사원명'},
            {value: '사원코드', text: '사원코드'},
            {value: '권한', text: '권한'}
        ];

        let optionsToUse = allOptions;
        if (role === 'C' || role === 'D') {
            // 기업관리자(C), PM(D)는 고객사명 옵션 제외
            optionsToUse = allOptions.filter(option => option.value !== '고객사명');
        }

        selectElement.innerHTML = '';
        optionsToUse.forEach(optionData => {
            const option = document.createElement('option');
            option.value = optionData.value;
            option.text = optionData.text;
            selectElement.add(option);
        });

        // 초기 데이터 로드
        fetchMembers(currentPage);

        // 엔터 키 이벤트 리스너 추가
        const searchInput = document.getElementById('searchTxt');
        const searchButton = document.getElementById('searchBtn');

        searchInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchButton.click();
            }
        });
        
        // 일괄 삭제 버튼 이벤트 리스너
        document.getElementById('bulkDeleteBtn').addEventListener('click', bulkDeleteAccounts);
    });

    document.getElementById('searchBtn').addEventListener('click', () => {
        currentPage = 1;
        fetchMembers(currentPage);
    });

    // "user-name" 링크 클릭 시 edit_account.html?i=<memberSeq> 이동
    document.querySelector('#projTbl').addEventListener('click', evt => {
        const link = evt.target.closest('a[data-id="user-name"]');
        if (link) {
            const memberSeq = link.getAttribute('data-member-seq');
            console.log("Clicked memberSeq:", memberSeq);
            if (!memberSeq) {
                alert('잘못된 데이터입니다.');
                return;
            }
            window.location = `./edit_account.html?i=${encodeURIComponent(
                memberSeq)}`;
        }
        
        // 체크박스 클릭 이벤트
        const checkbox = evt.target.closest('.member-checkbox');
        if (checkbox) {
            const memberSeq = parseInt(checkbox.value);
            if (checkbox.checked) {
                selectedMembers.add(memberSeq);
            } else {
                selectedMembers.delete(memberSeq);
            }
            updateBulkDeleteButton();
            updateSelectAllCheckbox();
        }
    });
    
    // 전체 선택 체크박스 이벤트
    document.getElementById('selectAllCheckbox').addEventListener('change', function() {
        const isChecked = this.checked;
        const memberCheckboxes = document.querySelectorAll('.member-checkbox');
        
        memberCheckboxes.forEach(checkbox => {
            checkbox.checked = isChecked;
            const memberSeq = parseInt(checkbox.value);
            if (isChecked) {
                selectedMembers.add(memberSeq);
            } else {
                selectedMembers.delete(memberSeq);
            }
        });
        
        updateBulkDeleteButton();
    });
    
    // 페이지 당 표시 개수 변경 이벤트
    document.getElementById('perPageSelect').addEventListener('change', function() {
        const selectedValue = this.value;
        if (selectedValue === 'all') {
            pageSize = 999999; // 매우 큰 숫자로 전체 가져오기
            globalPageSize = 999999;
        } else {
            pageSize = parseInt(selectedValue);
            globalPageSize = parseInt(selectedValue);
        }
        currentPage = 1;
        globalCurrentPage = 1;
        selectedMembers.clear(); // 선택 초기화
        updateBulkDeleteButton();
        fetchMembers(currentPage);
    });
    
    function updateBulkDeleteButton() {
        const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
        const selectedCountSpan = document.getElementById('selectedCount');
        
        selectedCountSpan.textContent = selectedMembers.size;
        
        if (selectedMembers.size > 0) {
            bulkDeleteBtn.disabled = false;
            bulkDeleteBtn.className = 'btn btn-danger bd-1';
        } else {
            bulkDeleteBtn.disabled = true;
            bulkDeleteBtn.className = 'btn btn-secondary bd-1';
        }
    }
    
    function updateSelectAllCheckbox() {
        const selectAllCheckbox = document.getElementById('selectAllCheckbox');
        const memberCheckboxes = document.querySelectorAll('.member-checkbox');
        const checkedBoxes = document.querySelectorAll('.member-checkbox:checked');
        
        if (memberCheckboxes.length === 0) {
            selectAllCheckbox.checked = false;
            selectAllCheckbox.indeterminate = false;
        } else if (checkedBoxes.length === memberCheckboxes.length) {
            selectAllCheckbox.checked = true;
            selectAllCheckbox.indeterminate = false;
        } else if (checkedBoxes.length > 0) {
            selectAllCheckbox.checked = false;
            selectAllCheckbox.indeterminate = true;
        } else {
            selectAllCheckbox.checked = false;
            selectAllCheckbox.indeterminate = false;
        }
    }
}

// 삭제 후 적절한 페이지로 이동하는 함수
function fetchMembersAfterDeletion() {
    // 먼저 현재 페이지에서 데이터를 시도
    const searchType = document.getElementById('searchOptionSelectOnAccountBoard').value;
    const searchText = document.getElementById('searchTxt').value.trim();

    let url = `/api/admin/accountBoard/all?page=${globalCurrentPage}&size=${globalPageSize}`;

    if (searchText !== '') {
        url = `/api/admin/accountBoard/search?page=${globalCurrentPage}&size=${globalPageSize}`
            + `&searchType=${encodeURIComponent(searchType)}`
            + `&searchText=${encodeURIComponent(searchText)}`;
    }

    fetch(url)
    .then(response => {
        if (!response.ok) {
            return response.json().then(errorData => {
                renderNoContentMessage(errorData.msg || "잠시 후 다시 시도해 주세요.");
                return null;
            });
        }
        return response.json().then(data => ({status: response.status, body: data}));
    })
    .then(result => {
        if (!result) return;
        
        const {status, body} = result;
        
        // 현재 페이지에 데이터가 없고 1페이지가 아닌 경우 1페이지로 이동
        if ((!body.members || body.members.length === 0) && globalCurrentPage > 1) {
            globalCurrentPage = 1;
            currentPage = 1;
            fetchMembers(1);
        } else {
            // 현재 페이지에 데이터가 있거나 1페이지인 경우 그대로 렌더링
            if (!body.members || body.members.length === 0) {
                renderNoContentMessage(body.msg || "검색 결과가 없습니다.");
                return;
            }
            renderTable(body.members, body.totalCount);

            if (typeof body.totalCount === 'number') {
                updatePagination(currentPage, pageSize, body.totalCount,
                    (p, s) => {
                        currentPage = p;
                        fetchMembers(currentPage);
                    });
            } else {
                clearPagination();
            }
        }
    })
    .catch(error => {
        console.error('삭제 후 데이터를 가져오는 중 오류 발생:', error);
        // 오류가 발생하면 1페이지로 이동
        globalCurrentPage = 1;
        currentPage = 1;
        fetchMembers(1);
    });
}

// 일괄 삭제 함수
function bulkDeleteAccounts() {
    const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
    
    // 비활성화 상태이면 실행하지 않음
    if (bulkDeleteBtn.disabled) {
        return;
    }
    
    const selectedMemberSeqs = Array.from(selectedMembers);
    
    if (selectedMemberSeqs.length === 0) {
        alert('삭제할 계정을 선택해주세요.');
        return;
    }
    
    const confirmMessage = `선택한 ${selectedMemberSeqs.length}개의 계정을 삭제하시겠습니까?\n\n※ 삭제 조건:\n- 활성 이벤트에 참여 중인 계정은 삭제할 수 없습니다\n- 발송 이력이 있는 계정은 삭제할 수 없습니다`;
    
    if (!confirm(confirmMessage)) {
        return;
    }
    
    // 로딩 상태 표시
    const originalText = bulkDeleteBtn.innerHTML;
    bulkDeleteBtn.innerHTML = '<span class="spinner-border spinner-border-sm mg-r-2"></span>삭제 중...';
    bulkDeleteBtn.disabled = true;
    
    fetch('/api/admin/member/bulk-delete', {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            memberSeqs: selectedMemberSeqs
        })
    })
    .then(response => response.json())
    .then(data => {
        bulkDeleteBtn.innerHTML = originalText;
        bulkDeleteBtn.disabled = false;
        
        if (data.resultCode === '0000') {
            let message = data.resultMsg;
            
            if (data.failCount > 0 && data.failDetails && data.failDetails.length > 0) {
                message += '\n\n[삭제 실패 상세]:';
                data.failDetails.forEach(detail => {
                    if (detail.staffId && detail.name) {
                        message += `\n- ${detail.staffId} (${detail.name}): ${detail.reason}`;
                    } else {
                        message += `\n- 계정 ID ${detail.memberSeq}: ${detail.reason}`;
                    }
                });
            }
            
            alert(message);
            
            // 성공한 멤버들만 선택에서 제거
            if (data.successCount > 0) {
                // 실패한 멤버들의 seq 목록 생성
                const failedMemberSeqs = new Set();
                if (data.failDetails && data.failDetails.length > 0) {
                    data.failDetails.forEach(detail => {
                        failedMemberSeqs.add(detail.memberSeq);
                    });
                }
                
                // 선택된 멤버 중에서 실패하지 않은 멤버들만 제거
                selectedMemberSeqs.forEach(memberSeq => {
                    if (!failedMemberSeqs.has(memberSeq)) {
                        selectedMembers.delete(memberSeq);
                    }
                });
            }
            
            updateBulkDeleteButton();
            
            // 현재 페이지와 페이지 크기 유지하면서 데이터 새로고침
            // 삭제 후 현재 페이지에 데이터가 없을 수 있으므로 적절한 페이지로 이동
            fetchMembersAfterDeletion();
        } else {
            alert('삭제 실패: ' + (data.resultMsg || '알 수 없는 오류가 발생했습니다.'));
        }
    })
    .catch(error => {
        console.error('Bulk delete error:', error);
        bulkDeleteBtn.innerHTML = originalText;
        bulkDeleteBtn.disabled = false;
        alert('삭제 중 오류가 발생했습니다: ' + error.message);
    });
}