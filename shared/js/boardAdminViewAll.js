let currentPage = 1;
const pageSize = 10;
let allSendingData = []; // 모든 데이터 저장
let filteredData = []; // 필터링된 데이터
let totalCount = 0;

// 검색 조건
let searchFilters = {
    dateFrom: '',
    dateTo: '',
    searchType: '전체',
    searchText: ''
};

document.addEventListener('DOMContentLoaded', function () {
    initializePage();
});

async function initializePage() {
    try {
        // 날짜 초기값 설정 (최근 30일)
        setDefaultDateRange();
        
        // 이벤트 리스너 설정
        setupEventListeners();
        
        // 초기 데이터 로드
        await loadAndRenderData();
        
    } catch (error) {
        console.error('페이지 초기화 중 에러 발생:', error);
        showErrorModal('페이지 로딩 중 오류가 발생했습니다.');
    }
}

function setDefaultDateRange() {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
    
    document.getElementById('searchDateA').value = formatDate(thirtyDaysAgo);
    document.getElementById('searchDateB').value = formatDate(today);
    
    searchFilters.dateFrom = formatDate(thirtyDaysAgo);
    searchFilters.dateTo = formatDate(today);
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}

function setupEventListeners() {
    // 검색 버튼
    document.getElementById('searchBtn').addEventListener('click', handleSearch);
    
    // 엑셀 다운로드 버튼
    document.getElementById('excelDownBtn').addEventListener('click', handleExcelDownload);
    
    // 검색 텍스트 엔터키
    document.getElementById('searchTxt').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    // 날짜 변경
    document.getElementById('searchDateA').addEventListener('change', function() {
        searchFilters.dateFrom = this.value;
    });
    
    document.getElementById('searchDateB').addEventListener('change', function() {
        searchFilters.dateTo = this.value;
    });
    
    // 검색 타입 변경
    const selectElement = document.querySelector('#slWrapper select');
    if (selectElement) {
        selectElement.addEventListener('change', function() {
            searchFilters.searchType = this.value;
        });
    }
}

async function loadAndRenderData() {
    try {
        showSpinner();
        
        // 검색 조건을 포함해서 API 호출
        const params = new URLSearchParams({
            page: 1,
            size: 2147483647,
            searchType: searchFilters.searchType || '',
            searchText: searchFilters.searchText || ''
        });
        
        const response = await fetch(`/api/send/records/all?${params.toString()}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('API Response:', data);
        
        if (data.validFlag) {
            allSendingData = data.sendings || [];
            totalCount = data.totalCount || 0;
            console.log('Loaded data count:', allSendingData.length);
            
            // 필터 적용 및 렌더링
            applyFiltersAndRender();
        } else {
            console.error('API Error:', data);
            showErrorModal(data.msg || '데이터를 불러오는데 실패했습니다.');
        }
        
    } catch (error) {
        console.error('데이터 로딩 중 에러:', error);
        showErrorModal('서버와의 통신 중 오류가 발생했습니다.');
    } finally {
        hideSpinner();
    }
}

function applyFiltersAndRender() {
    // 전화번호 형식 체크
    const isPhoneNumber = /^0\d{9,11}$/.test(searchFilters.searchText);
    const isPhoneSearch = (searchFilters.searchType === '발송번호') || 
                          (searchFilters.searchType === '전체' && isPhoneNumber);
    
    // 발송번호 검색이면 백엔드에서 이미 필터링됨, 추가 필터링 안함
    if (isPhoneSearch) {
        filteredData = allSendingData;
    } else {
        // 데이터 필터링
        filteredData = allSendingData.filter(item => {
            // 날짜 필터
            if (searchFilters.dateFrom && item.insDate) {
                // 시작일 00:00:00로 설정
                const startDateTime = new Date(searchFilters.dateFrom + 'T00:00:00');
                const itemDateTime = new Date(item.insDate);
                if (itemDateTime < startDateTime) return false;
            }
            
            if (searchFilters.dateTo && item.insDate) {
                // 종료일 23:59:59로 설정
                const endDateTime = new Date(searchFilters.dateTo + 'T23:59:59');
                const itemDateTime = new Date(item.insDate);
                if (itemDateTime > endDateTime) return false;
            }
            
            // 텍스트 검색 필터
            if (searchFilters.searchText && searchFilters.searchText.trim() !== '') {
                const searchText = searchFilters.searchText.toLowerCase();
                
                switch (searchFilters.searchType) {
                    case '조사원명':
                        // 완전일치 검색
                        return item.staffName && item.staffName.toLowerCase() === searchText;
                    case '조사명':
                        return item.eventName && item.eventName.toLowerCase().includes(searchText);
                    case '상품명':
                        return item.productName && item.productName.toLowerCase().includes(searchText);
                    case '전체':
                    default:
                        // 조사원명과 발송번호는 완전일치, 나머지는 부분일치
                        return (item.staffName && item.staffName.toLowerCase() === searchText) ||  // 조사원명 완전일치
                               (item.eventName && item.eventName.toLowerCase().includes(searchText)) ||  // 조사명 부분일치
                               (item.productName && item.productName.toLowerCase().includes(searchText)) ||  // 상품명 부분일치
                               (item.staffId && item.staffId.toLowerCase().includes(searchText));  // 조사원ID 부분일치
                }
            }
            
            return true;
        });
    }
    
    // 테이블 렌더링
    renderTable();
    
    // 페이지네이션 렌더링
    renderPagination();
}

function renderTable() {
    const tbody = document.querySelector('#projTbl tbody');
    if (!tbody) {
        console.error('Table tbody not found');
        return;
    }
    
    tbody.innerHTML = '';
    console.log('Rendering table with filtered data:', filteredData.length);
    
    if (filteredData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center">검색 결과가 없습니다.</td></tr>';
        return;
    }
    
    // 현재 페이지에 해당하는 데이터만 표시
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const pageData = filteredData.slice(startIndex, endIndex);
    
    pageData.forEach((item, index) => {
        const row = document.createElement('tr');
        
        // 상태에 따른 스타일 클래스와 텍스트
        const statusClass = getStatusClass(item.status);
        const statusText = getStatusText(item.status);
        
        row.innerHTML = `
            <td>${startIndex + index + 1}</td>
            <td>${item.staffId || '-'}</td>
            <td>${item.staffName || '-'}</td>
            <td>${item.reqGoodsId || '-'}</td>
            <td>${item.productName || '-'}</td>
            <td>${item.eventName || '-'}</td>
            <td>${item.reqPhoneNo ? formatPhoneNumber(item.reqPhoneNo) : '-'}</td>
            <td>${item.sentQuantity || 1}</td>
            <td><span class="badge ${statusClass}">${statusText}</span></td>
            <td>${formatPrice(item.price) || '-'}</td>
        `;
        
        tbody.appendChild(row);
    });
}

function getStatusClass(status) {
    switch (status) {
        case 'B': return 'badge-success';     // 발행
        case 'C': return 'badge-info';        // 교환
        case 'F': return 'badge-danger';      // 실패
        case 'G': return 'badge-danger';      // 재발송실패
        case 'H': return 'badge-warning';     // 구매취소(폐기)
        case 'J': return 'badge-secondary';   // 기간만료
        case 'BC': return 'badge-primary';    // 재발송
        case 'S': return 'badge-success';     // 성공
        case 'P': return 'badge-warning';     // 진행중
        case null:
        case undefined:
        case '': return 'badge-light';        // null 또는 빈 값
        default: return 'badge-secondary';
    }
}

function getStatusText(status) {
    switch (status) {
        case 'B': return '발행';
        case 'C': return '교환';
        case 'F': return '실패';
        case 'G': return '재발송실패';
        case 'H': return '구매취소';
        case 'J': return '기간만료';
        case 'BC': return '재발송';
        case 'S': return '성공';
        case 'P': return '진행중';
        case null:
        case undefined:
        case '': return '미처리'; // null 또는 빈 값
        default: return '알 수 없음'; // 알 수 없는 상태
    }
}

function formatPhoneNumber(phoneNo) {
    if (!phoneNo) return '';
    
    // 백엔드에서 이미 마스킹 처리된 형식을 그대로 사용
    // 형식: 010-****-1234
    return phoneNo;
}

function formatPrice(price) {
    if (!price) return '';
    return new Intl.NumberFormat('ko-KR').format(price) + '원';
}

function renderPagination() {
    const pagination = document.getElementById('pagination');
    pagination.innerHTML = '';
    
    const totalPages = Math.ceil(filteredData.length / pageSize);
    
    if (totalPages <= 1) return;
    
    // 이전 버튼
    if (currentPage > 1) {
        const prevButton = document.createElement('li');
        prevButton.className = 'page-item';
        prevButton.innerHTML = '<a class="page-link" href="javascript:void(0)" onclick="changePage(' + (currentPage - 1) + ')">‹</a>';
        pagination.appendChild(prevButton);
    }
    
    // 페이지 번호 버튼들
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    for (let i = startPage; i <= endPage; i++) {
        const pageButton = document.createElement('li');
        pageButton.className = i === currentPage ? 'page-item active' : 'page-item';
        pageButton.innerHTML = '<a class="page-link" href="javascript:void(0)" onclick="changePage(' + i + ')">' + i + '</a>';
        pagination.appendChild(pageButton);
    }
    
    // 다음 버튼
    if (currentPage < totalPages) {
        const nextButton = document.createElement('li');
        nextButton.className = 'page-item';
        nextButton.innerHTML = '<a class="page-link" href="javascript:void(0)" onclick="changePage(' + (currentPage + 1) + ')">›</a>';
        pagination.appendChild(nextButton);
    }
}

function changePage(page) {
    currentPage = page;
    applyFiltersAndRender();
}

async function handleSearch() {
    // 이전 검색 조건 저장
    const prevSearchType = searchFilters.searchType;
    const prevSearchText = searchFilters.searchText;
    
    // 검색 조건 업데이트
    searchFilters.dateFrom = document.getElementById('searchDateA').value;
    searchFilters.dateTo = document.getElementById('searchDateB').value;
    searchFilters.searchType = document.querySelector('#slWrapper select').value;
    searchFilters.searchText = document.getElementById('searchTxt').value;
    
    // 페이지를 1로 리셋
    currentPage = 1;
    
    // 발송번호 검색이거나, 전체 검색에서 전화번호 형식이면 백엔드에서 새로 데이터 로드
    const isPhoneNumber = /^0\d{9,11}$/.test(searchFilters.searchText); // 전화번호 형식 체크
    const wasPhoneSearch = prevSearchType === '발송번호' || 
                          (prevSearchType === '전체' && /^0\d{9,11}$/.test(prevSearchText));
    
    if (searchFilters.searchType === '발송번호' || 
        (searchFilters.searchType === '전체' && isPhoneNumber)) {
        // 발송번호 검색: 마스킹 해제된 데이터 로드
        await loadAndRenderData();
    } else if (wasPhoneSearch) {
        // 이전이 발송번호 검색이었으면 마스킹된 데이터를 다시 로드
        searchFilters.searchType = '';  // 일반 검색으로 표시
        searchFilters.searchText = '';  // 검색어 초기화
        await loadAndRenderData();  // 마스킹된 전체 데이터 로드
        
        // 검색 조건 복원
        searchFilters.searchType = document.querySelector('#slWrapper select').value;
        searchFilters.searchText = document.getElementById('searchTxt').value;
        
        // 클라이언트 사이드 필터링
        applyFiltersAndRender();
    } else {
        // 일반 검색: 클라이언트 사이드 필터링
        applyFiltersAndRender();
    }
}

async function handleExcelDownload() {
    // 모달 열기
    $('#excelDownloadModal').modal('show');
    
    // 입력 필드 초기화
    document.getElementById('downloadPassword').value = '';
    document.getElementById('downloadReason').value = '';
}

// 엑셀 다운로드 확인 버튼 이벤트 리스너
document.addEventListener('DOMContentLoaded', function() {
    const confirmBtn = document.getElementById('confirmDownloadBtn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', async function() {
            await confirmExcelDownload();
        });
    }
});

async function confirmExcelDownload() {
    const password = document.getElementById('downloadPassword').value;
    const reason = document.getElementById('downloadReason').value;
    
    if (!password || !reason) {
        alert('비밀번호와 다운로드 사유를 모두 입력해주세요.');
        return;
    }
    
    try {
        showSpinner();
        
        // 비밀번호 검증
        const verifyResponse = await fetch('/api/send/records/verify-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                password: password
            })
        });
        
        if (!verifyResponse.ok) {
            throw new Error('비밀번호 검증 실패');
        }
        
        const verifyResult = await verifyResponse.json();
        
        if (!verifyResult.validFlag) {
            alert('비밀번호가 일치하지 않습니다.');
            return;
        }
        
        // 엑셀 다운로드 파라미터 생성
        const params = new URLSearchParams({
            dateFrom: searchFilters.dateFrom,
            dateTo: searchFilters.dateTo,
            searchType: searchFilters.searchType,
            searchText: searchFilters.searchText,
            downloadReason: reason,
            format: 'excel'
        });
        
        // 모달 닫기
        $('#excelDownloadModal').modal('hide');
        
        // 엑셀 다운로드
        window.location.href = `/api/send/records/all/excel?${params.toString()}`;
        
    } catch (error) {
        console.error('엑셀 다운로드 중 에러:', error);
        showErrorModal('엑셀 다운로드 중 오류가 발생했습니다.');
    } finally {
        hideSpinner();
    }
}

function showSpinner() {
    // 스피너 표시 로직 (기존 common.js의 함수 사용)
    if (typeof addSpinner === 'function') {
        addSpinner();
    }
}

function hideSpinner() {
    // 스피너 숨김 로직 (기존 common.js의 함수 사용)
    if (typeof rmvSpinner === 'function') {
        rmvSpinner();
    }
}

function showErrorModal(message) {
    // 에러 모달 표시 (기존 구현이 있다면 사용, 없다면 alert 사용)
    if (typeof showErrorModal === 'function') {
        window.showErrorModal(message);
    } else {
        alert(message);
    }
}