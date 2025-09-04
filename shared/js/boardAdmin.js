// 현재 페이지 조회 데이터 설정
const currentPageName = document.body.dataset.page;

// 발송관리 페이지
if (currentPageName === 'sending-management') {
    let currentPage = 1;
    const pageSize = 5;

    // 데이터 페칭 함수
    function fetchSendings(page) {
        const searchText = document.getElementById('searchTxt').value.trim();
        const startDate = document.getElementById('searchDateA').value;
        const endDate = document.getElementById('searchDateB').value;

        let url = `/api/send/all?page=${page}&size=${pageSize}`;

        if (searchText !== '' || startDate !== '' || endDate !== '') {
            url = `/api/send/search?page=${page}&size=${pageSize}`;
            const params = new URLSearchParams();
            if (searchText !== '') {
                params.append('searchText', searchText);
            }
            if (startDate !== '') {
                params.append('startDate', startDate);
            }
            if (endDate !== '') {
                params.append('endDate', endDate);
            }
            url += `&${params.toString()}`;
        }

        fetch(url)
        .then(response => {
            if (response.status === 204) { // No Content
                renderNoContentMessage("발송 데이터가 없습니다.");
                return null;
            }
            if (!response.ok) {
                return response.json().then(errorData => {
                    switch (errorData.error) {
                        case "MissingCompanyInfo":
                        case "MissingSession":
                        case "InvalidRequestorData":
                        case "InvalidAuthorization":
                            renderNoContentMessage(errorData.message);
                            return null;
                        default:
                            throw new Error(
                                errorData.message || '잠시 후 다시 시도해 주세요.');
                    }
                });
            }
            return response.json();
        })
        .then(data => {
            if (!data) {
                return;
            }
            if (!data.validFlag) { // 유효하지 않은 응답 (오류)
                renderNoContentMessage(
                    data.message || "발송 데이터를 불러오는 중 문제가 발생했습니다.");
            } else { // 유효한 응답
                if (!data.sendings || data.sendings.length === 0) {
                    renderNoContentMessage(data.message || "검색 결과가 없습니다.");
                    updateTotalAmounts(
                        {totalUsedAmount: 0, totalRemainingAmount: 0});
                    clearPagination();
                } else {
                    renderProjectTable(data.sendings);
                    updateTotalAmounts(data.totalAmounts);

                    if (typeof data.totalCount === 'number') {
                        updatePagination(currentPage, pageSize, data.totalCount,
                            (p, s) => {
                                currentPage = p;
                                fetchSendings(currentPage);
                            });
                    } else {
                        clearPagination();
                    }
                }
            }
        })
        .catch(error => {
            console.error('발송 정보를 가져오는 중 오류 발생:', error);
            alert('발송 정보를 가져오는 중 오류 발생: ' + error.message);
        });
    }

    // 콘텐츠가 없을 때 메시지 표시
    function renderNoContentMessage(message) {
        const tbody = document.querySelector('#projTbl tbody');
        tbody.innerHTML = '';
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="10">${message}</td>`;
        tbody.appendChild(row);

        const pagination = document.getElementById('pagination');
        if (pagination) {
            pagination.innerHTML = '';
        }

        // 총 발송 금액과 잔액도 초기화
        updateTotalAmounts({totalUsedAmount: 0, totalRemainingAmount: 0});
    }

    // 테이블 렌더링 함수
    function renderProjectTable(sendings) {
        const tbody = document.querySelector('#projTbl tbody');
        tbody.innerHTML = '';

        if (!sendings || sendings.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `<td colspan="10">검색 결과가 없습니다.</td>`;
            tbody.appendChild(row);
            return;
        }

        sendings.forEach((sending, index) => {
            const row = document.createElement('tr');
            const rowNumber = (currentPage - 1) * pageSize + index + 1;
            row.innerHTML = `
                <td>${rowNumber}</td>
                <td>${formatDate(sending.insDate)}</td>
                <td>
                    <a href="javascript:void(0)" data-id="prj-ttl" data-eventSeq="${sending.eventSeq}">
                        ${sending.eventName}
                    </a>
                </td>
                <td>${formatNumber(sending.totalBudget)}</td>
                <td>${sending.totalQuantity}</td>
                <td>${formatNumber(sending.usedAmount)}</td>
                <td>${formatNumber(sending.remainingAmount)}</td>
                <td>${sending.researcherCount}</td>
                <td>
                    <a href="javascript:void(0)" class="register-btn" data-id="reg_goods" data-eventSeq="${sending.eventSeq}">
                        <span>등록</span>
                    </a>
                </td>
                <td>
                
                	<a href="javascript:void(0)" class="register-btn" data-id="reg_acc" data-eventSeq="${sending.eventSeq}">
                        <span>등록</span>
                    </a>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    // 날짜 포맷 함수
    function formatDate(dateString) {
        const date = new Date(dateString);
        if (isNaN(date)) {
            return '';
        }
        return date.toISOString().slice(0, 10); // YYYY-MM-DD
    }

    // 숫자 포맷 함수 (콤마 추가)
    function formatNumber(number) {
        return new Intl.NumberFormat('ko-KR').format(number);
    }

    // 총 금액 업데이트 함수
    function updateTotalAmounts(totalAmounts) {
        document.getElementById('amountCntTtl').textContent = formatNumber(
            totalAmounts.totalUsedAmount || 0);
        document.getElementById('balanceCntTtl').textContent = formatNumber(
            totalAmounts.totalRemainingAmount || 0);
    }

    // 페이지네이션 업데이트 함수
    function updatePagination(currentPage, pageSize, totalCount, loadFunction) {
        const pagination = document.querySelector('#pagination');
        pagination.innerHTML = '';

        const totalPages = Math.ceil(totalCount / pageSize);
        const groupSize = 10;

        if (totalPages <= 1) {
            const singleLi = createPageItem('1', null, 'active', loadFunction);
            pagination.appendChild(singleLi);
            return;
        }

        if (totalPages <= groupSize) {
            pagination.appendChild(
                createPageItem('<<', currentPage > 1 ? 1 : null, '',
                    loadFunction));
            pagination.appendChild(
                createPageItem('<', currentPage > 1 ? currentPage - 1 : null,
                    '', loadFunction));

            for (let i = 1; i <= totalPages; i++) {
                const extraClass = (i === currentPage) ? 'active' : '';
                pagination.appendChild(
                    createPageItem(i, (i === currentPage ? null : i),
                        extraClass, loadFunction));
            }

            pagination.appendChild(createPageItem('>',
                currentPage < totalPages ? currentPage + 1 : null, '',
                loadFunction));
            pagination.appendChild(createPageItem('>>',
                currentPage < totalPages ? totalPages : null, '',
                loadFunction));
        } else {
            const currentGroup = Math.floor((currentPage - 1) / groupSize); // zero-indexed
            const startPage = currentGroup * groupSize + 1;
            const endPage = Math.min(startPage + groupSize - 1, totalPages);

            const prevGroupPage = (currentGroup > 0) ? (startPage - groupSize)
                : 1;
            pagination.appendChild(
                createPageItem('<<', (currentGroup > 0) ? prevGroupPage : 1, '',
                    loadFunction));

            pagination.appendChild(
                createPageItem('<', currentPage > 1 ? currentPage - 1 : null,
                    '', loadFunction));

            for (let i = startPage; i <= endPage; i++) {
                const extraClass = (i === currentPage) ? 'active' : '';
                pagination.appendChild(
                    createPageItem(i, (i === currentPage ? null : i),
                        extraClass, loadFunction));
            }

            pagination.appendChild(createPageItem('>',
                currentPage < totalPages ? currentPage + 1 : null, '',
                loadFunction));

            const nextGroupPage = (endPage < totalPages) ? (endPage + 1)
                : totalPages;
            pagination.appendChild(createPageItem('>>',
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

    // 페이지네이션 클리어 함수
    function clearPagination() {
        const pagination = document.getElementById('pagination');
        if (pagination) {
            pagination.innerHTML = '';
        }
    }

    // 초기 데이터 로드 및 이벤트 설정
    document.addEventListener('DOMContentLoaded', function () {
        const isFirstLogin = sessionStorage.getItem('isFirstLogin');
        fetchSendings(currentPage);

        if (isFirstLogin === 'true') {
            // 초기 로그인 모달 표시 함수 호출
            firstModal();
            sessionStorage.setItem('isFirstLogin', 'false'); // 모달 표시 후 플래그 해제
        }

        // 검색 버튼 클릭 이벤트
        document.getElementById('searchBtn').addEventListener('click', () => {
            currentPage = 1;
            fetchSendings(currentPage);
        });

        // 엔터 키 검색 이벤트
        const searchInput = document.getElementById('searchTxt');
        const searchDateA = document.getElementById('searchDateA');
        const searchDateB = document.getElementById('searchDateB');

        [searchInput, searchDateA, searchDateB].forEach(input => {
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    document.getElementById('searchBtn').click();
                }
            });
        });
    });

    // 테이블 클릭 이벤트 핸들러 (단일 이벤트 리스너)
    document.querySelector('#projTbl').addEventListener('click', evt => {
        const link = evt.target.closest('a[data-id]');
        if (link) {
            const dataId = link.getAttribute('data-id');
            const eventSeq = link.getAttribute('data-eventSeq');

            switch (dataId) {
                case 'prj-ttl':
                    if (eventSeq) {
                        window.location = `./prj_detail.html?eventSeq=${encodeURIComponent(
                            eventSeq)}`;
                    } else {
                        alert('이벤트 시퀀스가 없습니다.');
                    }
                    break;

                case 'reg_goods':
                    if (eventSeq) {
                        // 상품 등록 팝업 페이지로 이동
                        go2page('./popup_prj_', 'popup', 'reg_goods', 900, 600, {"eventSeq": eventSeq});
                    } else {
                        alert('발송 시퀀스가 없습니다.');
                    }
                    break;

                case 'reg_acc':
                    if (eventSeq) {
                        // 조사원 등록 팝업 페이지로 이동 (eventSeq를 쿼리 파라미터로 전달)
                        go2page('./popup_prj_', 'popup', 'reg_acc', 900, 700, {"eventSeq": eventSeq});
                    } else {
                        alert('이벤트 시퀀스가 없습니다.');
                    }
                    break;

                default:
                    console.warn('알 수 없는 data-id:', dataId);
            }
        }
    });
    
    // 프로젝트 신규등록 권한
	function authNewPrj() {
	    let authStatus = document.querySelector('.namebox-wrap h5 span')?.textContent.trim();
	    
	    if (authStatus === 'SV') {
	        alert("프로젝트 신규등록 권한이 없습니다.");
	        return false;
	    } else {
			go2page('./new_prj');
		}
	}
}