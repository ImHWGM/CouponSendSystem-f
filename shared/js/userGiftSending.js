let currentPage = 1;
const pageSize = 10;
let currentEventSeq = null;
let allHistoryData = []; // 모든 데이터 저장
let filteredData = []; // 필터링된 데이터
let availableProducts = []; // 사용 가능한 상품 목록
let selectedProducts = new Set(); // 선택된 상품들
let phoneFilter = ''; // 전화번호 필터

document.addEventListener('DOMContentLoaded', function () {
    const isFirstLogin = sessionStorage.getItem('isFirstLogin');
    if (isFirstLogin === 'true') {
        firstModal();
    }

    // URL 파라미터 분석
    const params = new URLSearchParams(window.location.search);
    const eventSeq = params.get('eventSeq');
    currentEventSeq = eventSeq;

    // goodList.html 페이지인지 확인
    if (document.querySelector('#goodsTbl') && eventSeq) {
        loadAndRenderHistory(eventSeq, currentPage, pageSize);
    } else if (document.querySelector('#goodsTbl')) {
        // 이벤트 목록 페이지
        loadAndRenderEvents(currentPage, pageSize);
    }
});

async function loadAndRenderHistory(eventSeq, page, size) {
    try {
        // 모든 데이터를 한 번에 로드
        await loadAllHistoryData(eventSeq);
        
        // 상품 필터 UI 생성
        createProductFilterUI();
        
        // 초기 필터링 및 렌더링
        applyFiltersAndRender();
        
    } catch (error) {
        console.error('발송 내역 로딩 중 에러 발생:', error);
    }
}

// 모든 발송 내역 데이터 로드
async function loadAllHistoryData(eventSeq) {
    allHistoryData = [];
    let page = 1;
    let hasMoreData = true;
    let userInfoSet = false; // 사용자 정보 설정 여부 추적
    
    while (hasMoreData) {
        const response = await fetch(`/api/staff/history/${eventSeq}?page=${page}&size=100`, {
            method: 'GET',
            headers: {'Content-Type': 'application/json'}
        });
        
        if (!response.ok) {
            throw new Error('데이터 로딩 중 오류가 발생했습니다.');
        }
        
        const data = await response.json();
        
        // 사용자 정보는 첫 번째 응답에서 설정 (데이터가 있든 없든)
        if (!userInfoSet) {
            const userNameEl = document.getElementById('userName');
            const userPayEl = document.getElementById('userPay');
            if (userNameEl && data.userName) {
                userNameEl.textContent = data.userName;
            }
            if (userPayEl && data.sumPoint !== undefined) {
                userPayEl.textContent = Number(data.sumPoint).toLocaleString();
            }
            userInfoSet = true;
        }
        
        if (data.participants && data.participants.length > 0) {
            allHistoryData = allHistoryData.concat(data.participants);
            page++;
            
            if (data.participants.length < 100) {
                hasMoreData = false;
            }
        } else {
            hasMoreData = false;
        }
    }
}

// 상품 필터 UI 생성
function createProductFilterUI() {
    if (allHistoryData.length === 0) return;
    
    // 사용 가능한 상품 목록 추출
    availableProducts = [...new Set(allHistoryData.map(item => item.goodsName).filter(name => name))];
    
    if (availableProducts.length === 0) return;
    
    const productCheckboxesContainer = document.getElementById('productCheckboxes');
    const productFilterArea = document.getElementById('productFilterArea');
    
    productCheckboxesContainer.innerHTML = '';
    
    // 전체 선택 체크박스
    const allCheckboxCol = document.createElement('div');
    allCheckboxCol.className = 'col-md-3 mg-b-10';
    allCheckboxCol.innerHTML = `
        <label class="ckbox">
            <input type="checkbox" id="selectAllProducts" onchange="toggleAllProducts()">
            <span>전체</span>
        </label>
    `;
    productCheckboxesContainer.appendChild(allCheckboxCol);
    
    // 개별 상품 체크박스들
    availableProducts.forEach(product => {
        const checkboxCol = document.createElement('div');
        checkboxCol.className = 'col-md-3 mg-b-10';
        checkboxCol.innerHTML = `
            <label class="ckbox">
                <input type="checkbox" value="${product}" onchange="onProductChange('${product}')">
                <span>${product}</span>
            </label>
        `;
        productCheckboxesContainer.appendChild(checkboxCol);
    });
    
    // 전체 선택 상태로 초기화
    selectedProducts = new Set(availableProducts);
    updateCheckboxStates();
    
    // 필터 영역 표시
    productFilterArea.style.display = 'block';
}

function renderHistory(historyItems) {
    const tbody = document.querySelector('#goodsTbl tbody');
    tbody.innerHTML = '';

    if (historyItems && historyItems.length > 0) {
        historyItems.forEach((item, index) => {
            const tr = document.createElement('tr');
            
            // 넘버링 계산
            const rowNumber = (currentPage - 1) * pageSize + index + 1;
            
            // 발송시간 포맷팅
            const formatDate = (localDateTime) => {
                if (!localDateTime) return '-';
                try {
                    return localDateTime.replace('T', ' ');
                } catch (e) {
                    return '-';
                }
            };
            
            // 당일 발송 여부 확인 함수
            const isSentToday = (localDateTime) => {
                if (!localDateTime) return false;
                try {
                    const sendDate = new Date(localDateTime);
                    const today = new Date();
                    return sendDate.toDateString() === today.toDateString();
                } catch (e) {
                    return false;
                }
            };
            
            tr.innerHTML = `
                <td>${rowNumber}</td>
                <td>${item.eventName || '-'}</td>
                <td>${item.goodsName || '-'}</td>
                <td>${item.phoneNo || '-'}</td>
                <td>${formatDate(item.insDate)}</td>
                <td>${item.resReason || '-'}</td>
            `;
            
            tr.addEventListener('click', () => {
                let nextRow = tr.nextElementSibling;
                if (nextRow && nextRow.classList.contains("child")) {
                    nextRow.remove();
                } else {
                    // 당일 발송 여부 확인
                    const isTodaySent = isSentToday(item.insDate);
                    
                    // 쿠폰 취소 버튼은 당일 발송한 경우에만 표시
                    const cancelButtonHtml = isTodaySent ? 
                        `<li class="d-inline-block">
                            <a href="#" class="btn btn-danger" onclick="cancelCoupon('${item.resCode}', '${item.sendSeq}', '${item.status}', '${item.trId}')">쿠폰 취소</a>
                        </li>` : '';
                    
                    tr.insertAdjacentHTML("afterend", `
                        <tr class="child">
                            <td colspan="6">
                                <ul class="list-style-type-none mg-b-0 pd-0">
                                    <li class="d-inline-block mg-r-10">
                                        <a href="#" class="btn btn-outline-primary" onclick="resendFunction('${item.resCode}', '${item.sendSeq}', '${item.status}')">재발송</a>
                                    </li>
                                    ${cancelButtonHtml}
                                </ul>
                            </td>
                        </tr>
                    `);
                }
            });
            
            tbody.appendChild(tr);
        });
    } else {
        const tr = document.createElement('tr');
        tr.innerHTML = '<td colspan="6">발송 내역이 없습니다.</td>';
        tbody.appendChild(tr);
    }
}

async function resendFunction(resCode, sendSeq, status) {
	if (resCode != '1000') {
		alert("정상발송 건만 재발송이 가능합니다.");
		return;
	} else if (status === 'BC') {
		alert("재발송은 발송 건당 1회만 가능합니다.");
	} else {
		if (confirm("재발송 하시겠습니까?")) {
			spinner();
			
			try {
		        const response = await fetch('/api/resend/cpn', {
		            method: 'POST',
		            headers: {
		                'Content-Type': 'application/json',
		            },
		            body: JSON.stringify({
		                sendSeq: sendSeq
		            }),
		        });
		
		        if (!response.ok) {
		            const data = await response.json();
		            throw new Error(data.msg || 'Unknown error');
		        }
		
		        const data = await response.json();
		        alert(data.msg);
		        rmvSpinner();
		        location.reload();
		
		    } catch (error) {
		        console.error('Error:', error);
		        alert(error.message);
		        rmvSpinner();
		    }
		}
	}
}

// 쿠폰 취소를 위한 전역 변수
let cancelTrId = '';

// 쿠폰 취소 함수
function cancelCoupon(resCode, sendSeq, status, trId) {
	if (resCode != '1000') {
		alert("정상발송 건만 취소가 가능합니다.");
		return;
	}
	
	if (status === 'C' || status === 'BC') {
		alert("이미 취소된 쿠폰입니다.");
		return;
	}
	
	// 전역 변수에 trId 저장
	cancelTrId = trId;
	
	// 첫 번째 모달 표시
	$('#cancelModal1').modal('show');
}

// 두 번째 취소 모달 표시
function showSecondCancelModal() {
	$('#cancelModal1').modal('hide');
	$('#cancelModal2').modal('show');
}

// 최종 쿠폰 취소 진행
async function proceedCancelCoupon() {
	$('#cancelModal2').modal('hide');
	spinner();
	
	try {
		const response = await fetch('/api/cancel/cpn', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				trId: cancelTrId
			})
		});
		
		if (!response.ok) {
			const data = await response.json();
			throw new Error(data.msg || '취소 중 오류가 발생했습니다.');
		}
		
		const data = await response.json();
		alert(data.msg || '쿠폰이 취소되었습니다.');
		rmvSpinner();
		location.reload();
		
	} catch (error) {
		console.error('Error:', error);
		alert(error.message);
		rmvSpinner();
	}
}

function updatePagination(currentPage, pageSize, totalCount, loadFunction) {
    const pagination = document.querySelector('#pagination');
    pagination.innerHTML = '';

    const totalPages = (totalCount <= pageSize) ? 1 : Math.ceil(
        totalCount / pageSize);
    const groupSize = 10;

    if (totalPages <= 1) {
        const singleLi = createPageItem('1', null, 'active single-page', false,
            loadFunction);
        pagination.appendChild(singleLi);
        return;
    }

    if (totalPages <= groupSize) {
        pagination.appendChild(
            createPageItem('<<', currentPage > 1 ? 1 : null, '', true,
                loadFunction));
        const prevPage = currentPage > 1 ? currentPage - 1 : null;
        pagination.appendChild(
            createPageItem('<', prevPage, '', true, loadFunction));

        for (let i = 1; i <= totalPages; i++) {
            const extraClass = (i === currentPage) ? 'active' : '';
            pagination.appendChild(
                createPageItem(`${i}`, (i === currentPage) ? null : i,
                    extraClass, false, loadFunction));
        }

        const nextPage = currentPage < totalPages ? currentPage + 1 : null;
        pagination.appendChild(
            createPageItem('>', nextPage, '', true, loadFunction));
        pagination.appendChild(
            createPageItem('>>', currentPage < totalPages ? totalPages : null,
                '', true, loadFunction));
    } else {
        const currentGroup = Math.floor((currentPage - 1) / groupSize);
        const startPage = currentGroup * groupSize + 1;
        const endPage = Math.min(startPage + groupSize - 1, totalPages);
        const prevGroupPage = (currentGroup > 0) ? (startPage - groupSize) : 1;
        pagination.appendChild(
            createPageItem('<<', (currentGroup > 0) ? prevGroupPage : 1, '',
                true, loadFunction));
        const prevPage = currentPage > 1 ? currentPage - 1 : null;
        pagination.appendChild(
            createPageItem('<', prevPage, '', true, loadFunction));

        for (let i = startPage; i <= endPage; i++) {
            const extraClass = (i === currentPage) ? 'active' : '';
            pagination.appendChild(
                createPageItem(`${i}`, (i === currentPage) ? null : i,
                    extraClass, false, loadFunction));
        }

        const nextPage = currentPage < totalPages ? currentPage + 1 : null;
        pagination.appendChild(
            createPageItem('>', nextPage, '', true, loadFunction));
        const nextGroupPage = (endPage < totalPages) ? (endPage + 1)
            : totalPages;
        pagination.appendChild(createPageItem('>>',
            (endPage < totalPages) ? nextGroupPage : totalPages, '', true,
            loadFunction));
    }
}

function createPageItem(text, page, extraClass = '', isArrow = false,
    loadFunction) {
    const li = document.createElement('li');
    li.className = 'page-item ' + extraClass;

    const a = document.createElement('a');
    a.className = 'page-link';
    a.textContent = text;
    a.href = 'javascript:void(0)';

    if (isArrow) {
        li.classList.add('page-item-arrow');
    }

    if (page === null) {
        li.classList.add('disabled');
    } else {
        a.addEventListener('click', () => {
            currentPage = page;
            loadFunction(currentPage, pageSize);
        });
    }

    li.appendChild(a);
    return li;
}

// 필터 적용 및 렌더링
function applyFiltersAndRender() {
    // 상품 필터 적용
    let filtered = allHistoryData.filter(item => {
        // 아무 상품도 선택되지 않았으면 아무것도 보이지 않음
        if (selectedProducts.size === 0) {
            return false;
        }
        // 모든 상품이 선택되었으면 전체 보여줌
        if (selectedProducts.size === availableProducts.length) {
            return true;
        }
        // 선택된 상품만 보여줌
        return selectedProducts.has(item.goodsName);
    });
    
    // 전화번호 필터 적용
    if (phoneFilter) {
        filtered = filtered.filter(item => {
            if (!item.phoneNo) return false;
            const phoneNo = item.phoneNo.replace(/-/g, '');
            return phoneNo.includes(phoneFilter);
        });
    }
    
    filteredData = filtered;
    currentPage = 1; // 필터 적용 시 첫 페이지로 이동
    
    // 현재 페이지 데이터 렌더링
    renderCurrentPageData();
    
    // 페이지네이션 업데이트
    updatePagination(currentPage, pageSize, filteredData.length, 
        (p, s) => goToPage(p, s));
}

// 현재 페이지 데이터 렌더링
function renderCurrentPageData() {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const pageData = filteredData.slice(startIndex, endIndex);
    
    renderHistory(pageData);
}

// 페이지 이동
function goToPage(page, size) {
    currentPage = page;
    renderCurrentPageData();
    updatePagination(page, size, filteredData.length, (p, s) => goToPage(p, s));
}

// 전체 상품 선택/해제
function toggleAllProducts() {
    const selectAllCheckbox = document.getElementById('selectAllProducts');
    
    if (selectAllCheckbox.checked) {
        selectedProducts = new Set(availableProducts);
    } else {
        selectedProducts.clear();
    }
    
    updateCheckboxStates();
    applyFiltersAndRender();
}

// 개별 상품 선택 변경
function onProductChange(product) {
    const checkbox = document.querySelector(`input[value="${product}"]`);
    
    if (checkbox.checked) {
        selectedProducts.add(product);
    } else {
        selectedProducts.delete(product);
    }
    
    updateCheckboxStates();
    applyFiltersAndRender();
}

// 체크박스 상태 업데이트
function updateCheckboxStates() {
    const selectAllCheckbox = document.getElementById('selectAllProducts');
    
    // 개별 체크박스 상태 업데이트
    availableProducts.forEach(product => {
        const checkbox = document.querySelector(`input[value="${product}"]`);
        if (checkbox) {
            checkbox.checked = selectedProducts.has(product);
        }
    });
    
    // 전체 선택 체크박스 상태 업데이트
    if (selectAllCheckbox) {
        if (selectedProducts.size === 0) {
            selectAllCheckbox.checked = false;
            selectAllCheckbox.indeterminate = false;
        } else if (selectedProducts.size === availableProducts.length) {
            selectAllCheckbox.checked = true;
            selectAllCheckbox.indeterminate = false;
        } else {
            selectAllCheckbox.checked = false;
            selectAllCheckbox.indeterminate = true;
        }
    }
}

// 전화번호 검색
function searchByPhone() {
    const phoneSearchTxt = document.getElementById('phoneSearchTxt').value.trim();
    phoneFilter = phoneSearchTxt;
    applyFiltersAndRender();
}

// 모든 필터 초기화
function resetAllFilters() {
    // 전화번호 필터 초기화
    document.getElementById('phoneSearchTxt').value = '';
    phoneFilter = '';
    
    // 상품 필터 초기화 (전체 선택)
    selectedProducts = new Set(availableProducts);
    updateCheckboxStates();
    
    // 필터 적용
    applyFiltersAndRender();
}

// 기존 검색 기능들 (호환성을 위해 유지)
async function searchHistory() {
    const searchOption = document.getElementById('searchOption').value;
    const searchTxt = document.getElementById('searchTxt').value.trim();
    
    if (searchOption && !searchTxt) {
        alert('검색어를 입력해주세요.');
        return;
    }
    
    if (!searchOption && searchTxt) {
        alert('검색 조건을 선택해주세요.');
        return;
    }
    
    // 검색 모드 설정
    isSearchMode = true;
    searchParams = {
        searchOption: searchOption,
        searchTxt: searchTxt
    };
    currentPage = 1;
    
    try {
        // 전화번호 검색은 클라이언트에서 처리, 상품명 검색은 서버에서 처리
        if (searchOption === '발신번호') {
            await clientSidePhoneSearch(searchTxt);
        } else {
            await serverSideSearch(searchOption, searchTxt);
        }
    } catch (error) {
        console.error('검색 중 에러 발생:', error);
        alert('검색 중 오류가 발생했습니다.');
    }
}

// 클라이언트 사이드 전화번호 검색
async function clientSidePhoneSearch(phoneSearchTxt) {
    // 모든 데이터를 가져온다 (페이지네이션 없이)
    let allData = [];
    let page = 1;
    let hasMoreData = true;
    
    while (hasMoreData) {
        const response = await fetch(`/api/staff/history/${currentEventSeq}?page=${page}&size=100`, {
            method: 'GET',
            headers: {'Content-Type': 'application/json'}
        });
        
        if (!response.ok) {
            throw new Error('데이터 로딩 중 오류가 발생했습니다.');
        }
        
        const data = await response.json();
        
        if (data.participants && data.participants.length > 0) {
            allData = allData.concat(data.participants);
            page++;
            
            // 가져온 데이터가 요청한 크기보다 작으면 마지막 페이지
            if (data.participants.length < 100) {
                hasMoreData = false;
            }
        } else {
            hasMoreData = false;
        }
        
        // 사용자 정보는 첫 번째 응답에서만 설정
        if (page === 2) {
            const userNameEl = document.getElementById('userName');
            const userPayEl = document.getElementById('userPay');
            if (userNameEl && data.userName) {
                userNameEl.textContent = data.userName;
            }
            if (userPayEl && data.sumPoint !== undefined) {
                userPayEl.textContent = Number(data.sumPoint).toLocaleString();
            }
        }
    }
    
    // 전화번호로 필터링
    const filteredData = allData.filter(item => {
        if (!item.phoneNo) return false;
        // 하이픈 제거 후 검색
        const phoneNo = item.phoneNo.replace(/-/g, '');
        return phoneNo.includes(phoneSearchTxt);
    });
    
    // 페이지네이션을 위해 현재 페이지 데이터만 표시
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const pageData = filteredData.slice(startIndex, endIndex);
    
    renderHistory(pageData);
    
    // 필터링된 데이터로 페이지네이션 업데이트
    updatePagination(currentPage, pageSize, filteredData.length, 
        (p, s) => clientSidePhoneSearchPagination(p, s, filteredData));
}

// 클라이언트 사이드 전화번호 검색 페이지네이션
function clientSidePhoneSearchPagination(page, size, filteredData) {
    currentPage = page;
    const startIndex = (page - 1) * size;
    const endIndex = startIndex + size;
    const pageData = filteredData.slice(startIndex, endIndex);
    
    renderHistory(pageData);
    updatePagination(page, size, filteredData.length, 
        (p, s) => clientSidePhoneSearchPagination(p, s, filteredData));
}

// 서버 사이드 검색 (상품명 등)
async function serverSideSearch(searchOption, searchTxt) {
    let url = `/api/staff/history/${currentEventSeq}?page=${currentPage}&size=${pageSize}`;
    
    if (searchOption && searchTxt) {
        url += `&searchOption=${encodeURIComponent(searchOption)}&searchTxt=${encodeURIComponent(searchTxt)}`;
    }
    
    const response = await fetch(url, {
        method: 'GET',
        headers: {'Content-Type': 'application/json'}
    });

    if (!response.ok) {
        throw new Error('검색 중 오류가 발생했습니다.');
    }

    const data = await response.json();
    
    // 사용자 정보 업데이트
    const userNameEl = document.getElementById('userName');
    const userPayEl = document.getElementById('userPay');
    if (userNameEl && data.userName) {
        userNameEl.textContent = data.userName;
    }
    if (userPayEl && data.sumPoint !== undefined) {
        userPayEl.textContent = Number(data.sumPoint).toLocaleString();
    }

    renderHistory(data.participants);

    if (typeof data.totalParticipants === 'number') {
        updatePagination(currentPage, pageSize, data.totalParticipants, 
            (p, s) => searchHistoryWithPage(p, s));
    }
}

// 페이지네이션과 함께 검색 실행
async function searchHistoryWithPage(page, size) {
    if (!isSearchMode) {
        loadAndRenderHistory(currentEventSeq, page, size);
        return;
    }
    
    try {
        let url = `/api/staff/history/${currentEventSeq}?page=${page}&size=${size}`;
        
        if (searchParams.searchOption && searchParams.searchTxt) {
            url += `&searchOption=${encodeURIComponent(searchParams.searchOption)}&searchTxt=${encodeURIComponent(searchParams.searchTxt)}`;
        }
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {'Content-Type': 'application/json'}
        });

        if (!response.ok) {
            throw new Error('검색 중 오류가 발생했습니다.');
        }

        const data = await response.json();
        
        renderHistory(data.participants);

        if (typeof data.totalParticipants === 'number') {
            updatePagination(page, size, data.totalParticipants, 
                (p, s) => searchHistoryWithPage(p, s));
        }
    } catch (error) {
        console.error('검색 중 에러 발생:', error);
    }
}

// 검색 초기화
function resetSearch() {
    document.getElementById('searchOption').value = '';
    document.getElementById('searchTxt').value = '';
    
    isSearchMode = false;
    searchParams = {};
    currentPage = 1;
    
    loadAndRenderHistory(currentEventSeq, currentPage, pageSize);
}