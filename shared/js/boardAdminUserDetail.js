document.addEventListener('DOMContentLoaded', function () {
    const urlParams = new URLSearchParams(window.location.search);
    const eventSeq = urlParams.get('eventSeq');
    const memberId = urlParams.get('memberId');

    const projTbl = document.querySelector('#projTbl tbody');

    let currentPage = 1;
    const pageSize = 10;

    function fetchUserDetail(page) {
        const searchTxt = document.getElementById('searchTxt').value.trim();
        const slWrapper = document.querySelector('#slWrapper select');
        const searchOption = slWrapper ? slWrapper.value : '전체';

        let url = `/api/staff/send/detail/${eventSeq}/all?memberId=${encodeURIComponent(
            memberId)}&page=${page}&size=${pageSize}`;

        if (searchOption !== '전체' && searchTxt !== '') {
            url = `/api/staff/send/detail/${eventSeq}/search?memberId=${encodeURIComponent(
                memberId)}&page=${page}&size=${pageSize}`;
            // searchOption: "상품명", "발신번호"
            url += `&searchOption=${encodeURIComponent(
                searchOption)}&searchTxt=${encodeURIComponent(searchTxt)}`;
        }

        fetch(url)
        .then(response => {
            return response.json().then(data => {
                if (!response.ok) {
                    // HTTP 오류 응답 처리
                    throw new Error(data.message || '잠시 후 다시 시도해 주세요.');
                }
                return data;
            });
        })
        .then(data => {
            if (!data.validFlag) { // 유효하지 않은 응답 (오류)
                renderNoContentMessage(
                    data.sysMsg || "발송 데이터를 불러오는 중 문제가 발생했습니다.");
            } else { // 유효한 응답
                if (!data.participants || data.participants.length === 0) {
                    renderNoContentMessage("발송 내역이 없습니다.");
                    clearPagination();
                } else {
                    renderUserDetail(data.participants, data.totalParticipants);

                    if (typeof data.totalParticipants === 'number') {
                        updatePagination(currentPage, pageSize,
                            data.totalParticipants,
                            (p, s) => {
                                currentPage = p;
                                fetchUserDetail(currentPage);
                            });
                    } else {
                        clearPagination();
                    }
                }
            }
        })
        .catch(error => {
            console.error('조사원 상세 정보를 가져오는 중 오류 발생:', error);
            renderNoContentMessage(
                error.message || '발송 정보를 가져오는 중 오류가 발생했습니다.');
        });
    }

    function renderNoContentMessage(message) {
        projTbl.innerHTML = '';
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="8">${message}</td>`;
        projTbl.appendChild(row);
        clearPagination();
    }

    function renderUserDetail(participants, totalParticipants) {
        projTbl.innerHTML = '';

        participants.forEach((participant, index) => {
            const row = document.createElement('tr');
            const rowNumber = (currentPage - 1) * pageSize + index + 1;
            row.innerHTML = `
                <td>${rowNumber}</td>
                <td>${participant.memberId || ''}</td>
                <td>${participant.staffName || ''}</td>
                <td>${participant.goodsCode || ''}</td>
                <td>${participant.goodsName || ''}</td>
                <td>${participant.eventName || ''}</td>
                <td>${participant.phoneNo || ''}</td>
                <td>${participant.resCode == '1000' ? '1' : '0'}</td>
                <td style="color: ${participant.resCode == '1000' ? 'blue' : 'red'};">
				    ${participant.resReason || ''}
				</td>
                <td>${formatNumber(participant.price || 0)}</td>
            `;
            projTbl.appendChild(row);
        });
    }

    function formatNumber(number) {
        return new Intl.NumberFormat('ko-KR').format(number);
    }

    function updatePagination(currentPage, pageSize, totalCount, loadFunction) {
        const paginationContainer = document.querySelector('.pagination');
        paginationContainer.innerHTML = '';

        const totalPages = Math.ceil(totalCount / pageSize);
        const maxButtons = 10;

        if (totalPages === 0) {
            return;
        }

        // First page
        paginationContainer.appendChild(
            createPageItem('<<', currentPage > 1 ? 1 : null, 'hidden-xs-down',
                loadFunction));
        // Previous page
        paginationContainer.appendChild(
            createPageItem('<', currentPage > 1 ? currentPage - 1 : null, '',
                loadFunction));

        const startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
        const endPage = Math.min(totalPages, startPage + maxButtons - 1);

        for (let i = startPage; i <= endPage; i++) {
            paginationContainer.appendChild(
                createPageItem(i, i === currentPage ? null : i,
                    i === currentPage ? 'active' : '', loadFunction)
            );
        }

        if (totalPages > maxButtons) {
            // 줄임표
            const ellipsisLi = document.createElement('li');
            ellipsisLi.className = 'page-item disabled';
            ellipsisLi.innerHTML = '<span class="page-link">...</span>';
            paginationContainer.appendChild(ellipsisLi);

            // Last page
            paginationContainer.appendChild(createPageItem(totalPages,
                currentPage !== totalPages ? totalPages : null, '',
                loadFunction));
        }

        // Next page
        paginationContainer.appendChild(createPageItem('>',
            currentPage < totalPages ? currentPage + 1 : null, '',
            loadFunction));
        // Last page
        paginationContainer.appendChild(
            createPageItem('>>', currentPage < totalPages ? totalPages : null,
                'hidden-xs-down', loadFunction));
    }

    function createPageItem(text, page, extraClass = '', loadFunction) {
        const li = document.createElement('li');
        li.className = 'page-item ' + extraClass;

        const a = document.createElement('a');
        a.className = 'page-link';
        a.href = 'javascript:void(0)';
        a.textContent = text;

        if (page !== null) {
            a.addEventListener('click', () => {
                loadFunction(page, pageSize);
            });
        } else {
            li.classList.add('active');
        }

        li.appendChild(a);
        return li;
    }

    function clearPagination() {
        const pagination = document.querySelector('.pagination');
        if (pagination) {
            pagination.innerHTML = '';
        }
    }

    document.getElementById('searchBtn').addEventListener('click', () => {
        currentPage = 1;
        fetchUserDetail(currentPage);
    });

    // 초기 로드
    fetchUserDetail(currentPage);

    if (eventSeq) {
        const prjDetailLink = document.getElementById('prjDetailLink');
        if (prjDetailLink) {
            prjDetailLink.href = `./prj_detail.html?eventSeq=${encodeURIComponent(
                eventSeq)}`;
        }
    }
    
//    document.getElementById('excelDownBtn').addEventListener('click', async () => {
//        try {
//			const response = await fetch('/api/common/auth/get-role', {
//				method: 'GET',
//				credentials: 'include'
//			});
//		
//			const data = await response.json();
//			if (response.ok) {
//				return data.role;
//			} else {
//				console.error('Failed to get user role');
//				return null;
//			}
//		} catch (error) {
//			console.error('Error fetching user role:', error);
//			return null;
//		}
//    });
});
