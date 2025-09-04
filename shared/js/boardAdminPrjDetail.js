document.addEventListener('DOMContentLoaded', function () {
    const urlParams = new URLSearchParams(window.location.search);
    const eventSeq = urlParams.get('eventSeq');

    const projTbl = document.querySelector('#projTbl tbody');
    const amountCnt = document.getElementById('amountCnt');
    const balanceCnt = document.getElementById('balanceCnt');
    const prjName = document.getElementById('prjName');

    let currentPage = 1;
    const pageSize = 10;
    
    // 변경된 입력값들을 추적
    let changedInputs = new Map();
    let originalValues = new Map();
    let memberInfoMap = new Map(); // memberSeq를 키로 조사원 정보 저장
    let totalAllocatedAmount = 0;
    let maxTotalAmount = 0;

    const prjEditBtn = document.getElementById('prjEditBtn');
    const bulkSaveBtn = document.getElementById('bulk_save_btn');

    if (prjEditBtn) {
        prjEditBtn.addEventListener('click', () => {
            go2page('prj_edit', 'page', '', '', '', {'eventSeq': eventSeq});
        });
    }

    function fetchProjectParticipants(page) {
        // 로딩시작
        spinner();

        const searchTxt = document.getElementById('searchTxt').value.trim();
        const slWrapper = document.querySelector('#slWrapper select');
        const searchOption = slWrapper ? slWrapper.value : '전체';

        let url = `/api/admin/project/detail/${eventSeq}/all?page=${page}&size=${pageSize}`;

        if (searchOption !== '전체' && searchTxt !== '') {
            url += `&searchOption=${encodeURIComponent(
                searchOption)}&searchTxt=${encodeURIComponent(searchTxt)}`;
        }

        if (searchOption === '전체' && searchTxt !== '') {
            url += `&searchOption=${encodeURIComponent(
                searchOption)}&searchTxt=${encodeURIComponent(searchTxt)}`;
        }

        fetch(url)
        .then(response => response.json())
        .then(data => {
            // 로딩종료
            rmvSpinner();

            if (!data) {
                return;
            }

            if (!data.validFlag) {
                renderNoContentMessage(data.msg);
                return;
            }

            // 성공 응답 처리
            renderProjectParticipants(
                data.participants,
                data.totalParticipants,
                data.projectProducts
            );
            updateProjectInfo(data.totalSendPoint, data.sendRemainPoint,
                data.eventName);

            if (typeof data.totalParticipants === 'number') {
                updatePagination(currentPage, pageSize,
                    data.totalParticipants, (p, s) => {
                        currentPage = p;
                        fetchProjectParticipants(currentPage);
                    });
            } else {
                clearPagination();
            }
        })
        .catch(error => {
            // 로딩종료
            rmvSpinner();
            alert('프로젝트 상세 정보를 가져오는 중 오류 발생: ' + error.message);
        });
    }

    // 검색 버튼 클릭 이벤트
    document.getElementById('searchBtn').addEventListener('click', () => {
        currentPage = 1;
        fetchProjectParticipants(currentPage);
    });

    function renderNoContentMessage(message) {
        projTbl.innerHTML = '';
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="8">${message}</td>`;
        projTbl.appendChild(row);
        clearPagination();
    }

    // 테이블 헤더 업데이트 함수
    function updateTableHeader(projectProducts) {
        const table = document.getElementById('projTbl');
        const existingHeader = table.querySelector('thead');
        
        // 기존 헤더 제거
        if (existingHeader) {
            existingHeader.remove();
        }
        
        // 새 헤더 생성
        const thead = document.createElement('thead');
        
        if (projectProducts && projectProducts.length > 1) {
            // 다중 상품인 경우 - 2행 헤더
            const headerRow1 = document.createElement('tr');
            headerRow1.innerHTML = `
                <th rowspan="2">순번</th>
                <th rowspan="2">조사원ID</th>
                <th rowspan="2">조사원명</th>
                <th rowspan="2">배정금액</th>
                <th rowspan="2">총 배정수량</th>
            `;
            
            // 각 상품에 대해 3개 컬럼 추가
            projectProducts.forEach(product => {
                const th = document.createElement('th');
                th.setAttribute('colspan', '3');
                th.style.textAlign = 'center';
                th.style.paddingBottom = '0';
                th.innerHTML = `<h6 style="vertical-align: middle; margin: 0;">${product.productName}</h6>`;
                headerRow1.appendChild(th);
            });
            
            const headerRow2 = document.createElement('tr');
            // 상품별 세부 헤더
            projectProducts.forEach(() => {
                headerRow2.innerHTML += `
                    <th class="tx-center">배정수량</th>
                    <th>발송수량</th>
                    <th>잔여수량</th>
                `;
            });
            
            thead.appendChild(headerRow1);
            thead.appendChild(headerRow2);
        } else {
            // 단일 상품인 경우 - 2행 헤더 (상품명 표시)
            const headerRow1 = document.createElement('tr');
            headerRow1.innerHTML = `
                <th rowspan="2">순번</th>
                <th rowspan="2">조사원ID</th>
                <th rowspan="2">조사원명</th>
                <th rowspan="2">배정금액</th>
                <th rowspan="2">총 배정수량</th>
            `;
            
            // 단일 상품 정보가 있다면 상품명 표시, 없다면 기본 텍스트
            const productName = projectProducts && projectProducts.length > 0 ? projectProducts[0].productName : '상품';
            const th = document.createElement('th');
            th.setAttribute('colspan', '3');
            th.style.textAlign = 'center';
            th.style.paddingBottom = '0';
            th.innerHTML = `<h6 style="vertical-align: middle; margin: 0;">${productName}</h6>`;
            headerRow1.appendChild(th);
            
            const headerRow2 = document.createElement('tr');
            headerRow2.innerHTML = `
                <th class="tx-center">배정수량</th>
                <th>발송수량</th>
                <th>잔여수량</th>
            `;
            
            thead.appendChild(headerRow1);
            thead.appendChild(headerRow2);
        }
        
        table.insertBefore(thead, table.querySelector('tbody'));
    }
    
    // 상품이 없을 때의 테이블 헤더 (조사원 정보만 표시)
    function updateTableHeaderForNoProducts() {
        const table = document.getElementById('projTbl');
        const existingThead = table.querySelector('thead');
        if (existingThead) {
            existingThead.remove();
        }
        
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        headerRow.innerHTML = `
            <th>순번</th>
            <th>조사원ID</th>
            <th>조사원명</th>
        `;
        
        thead.appendChild(headerRow);
        table.insertBefore(thead, table.querySelector('tbody'));
    }

    // 컬럼 스팬 계산 함수
    function calculateColSpan(projectProducts) {
        if (projectProducts && projectProducts.length > 1) {
            return 5 + (projectProducts.length * 3); // 고정 5개 + 상품당 3개
        }
        return 8; // 기본 8개 컬럼
    }

    function renderProjectParticipants(participants, totalParticipants, projectProducts) {
	    projTbl.innerHTML = '';
	    
	    // 변경 추적 초기화
	    changedInputs.clear();
	    originalValues.clear();
	    memberInfoMap.clear();
	    
	    // 버튼은 항상 보이되 초기에는 비활성화
	    updateBulkSaveButton();

	    // 상품이 없는 경우 안내 메시지와 상품 등록 버튼 표시
	    if (!projectProducts || projectProducts.length === 0) {
	        // 테이블 헤더를 기본 헤더로 설정 (상품 관련 컬럼 제외)
	        updateTableHeaderForNoProducts();
	        
	        if (!participants || participants.length === 0) {
	            const row = document.createElement('tr');
	            row.innerHTML = `<td colspan="3" style="text-align: center; padding: 40px;">
	                <div style="color: #666; margin-bottom: 20px;">
	                    <h5>등록된 상품이 없습니다.</h5>
	                    <p>상품 등록을 진행해주세요.</p>
	                </div>
	                <button onclick="javascript:void(0)" class="btn btn-primary pd-x-20 pd-y-8" id="register_product_btn">
	                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
	                        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
	                        <line x1="3" y1="6" x2="21" y2="6"></line>
	                        <path d="M16 10a4 4 0 0 1-8 0"></path>
	                    </svg>
	                    <span>상품 등록</span>
	                </button>
	            </td>`;
	            projTbl.appendChild(row);
	            
	            // 상품 등록 버튼 이벤트 추가
	            document.getElementById('register_product_btn').addEventListener('click', () => {
	                go2page('./popup_prj_', 'popup', 'reg_goods', 900, 600, {"eventSeq": eventSeq});
	            });
	            
	            clearPagination();
	            return;
	        } else {
	            // 조사원은 있지만 상품이 없는 경우 - 테이블 헤더를 기본 헤더로 설정 (상품 관련 컬럼 제외)
	            updateTableHeaderForNoProducts();
	            
	            // 먼저 안내 메시지 표시
	            const messageRow = document.createElement('tr');
	            messageRow.innerHTML = `<td colspan="3" style="text-align: center; padding: 20px; background-color: #f8f9fa; border-bottom: 2px solid #dee2e6;">
	                <div style="color: #6c757d; margin-bottom: 15px;">
	                    <h6 style="margin-bottom: 10px; color: #495057;">등록된 상품이 없습니다.</h6>
	                    <p style="margin-bottom: 15px; font-size: 14px;">상품 등록을 먼저 진행해주세요.</p>
	                    <button onclick="javascript:void(0)" class="btn btn-primary btn-sm pd-x-15 pd-y-6" id="register_product_btn">
	                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
	                            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 2-2V6l-3-4z"></path>
	                            <line x1="3" y1="6" x2="21" y2="6"></line>
	                            <path d="M16 10a4 4 0 0 1-8 0"></path>
	                        </svg>
	                        <span>상품 등록</span>
	                    </button>
	                </div>
	            </td>`;
	            projTbl.appendChild(messageRow);
	            
	            // 상품 등록 버튼 이벤트 추가
	            document.getElementById('register_product_btn').addEventListener('click', () => {
	                go2page('./popup_prj_', 'popup', 'reg_goods', 900, 600, {"eventSeq": eventSeq});
	            });
	            
	            // 조사원 목록도 함께 표시
	            participants.forEach((participant, index) => {
	                const row = document.createElement('tr');
	                const rowNumber = (currentPage - 1) * pageSize + index + 1;
	                
	                // 권한에 따른 행 스타일 설정
	                const isAdmin = participant.authStatus && participant.authStatus !== 'E';
	                if (isAdmin) {
	                    row.style.backgroundColor = '#ffe6e6'; // 연한 붉은색
	                }
	                
	                // 권한 표시 텍스트
	                let authDisplay = '';
	                if (participant.authStatus) {
	                    switch(participant.authStatus) {
	                        case 'A': authDisplay = '<small class="text-danger">[디버거]</small><br>'; break;
	                        case 'B': authDisplay = '<small class="text-danger">[최고관리자]</small><br>'; break;
	                        case 'C': authDisplay = '<small class="text-danger">[기업관리자]</small><br>'; break;
	                        case 'D': authDisplay = '<small class="text-danger">[SV]</small><br>'; break;
	                        case 'E': authDisplay = ''; break; // 조사원은 표시 안함
	                        default: authDisplay = '';
	                    }
	                }
	                
	                row.innerHTML = `
	                    <td>${rowNumber}</td>
	                    <td>${authDisplay}${participant.staffId || ''}</td>
	                    <td><a href="javascript:void(0)" data-id="user-name-detail">${participant.staffName || ''}</a></td>
	                `;
	                
	                projTbl.appendChild(row);
	            });
	            
	            updatePagination(currentPage, pageSize, totalParticipants, fetchProjectParticipants);
	            return;
	        }
	    }

	    // 프로젝트 상품 수에 따라 테이블 헤더 업데이트
	    updateTableHeader(projectProducts);
	
	    if (!participants || participants.length === 0) {
	        const colSpan = calculateColSpan(projectProducts);
	        const row = document.createElement('tr');
	        
	        // 상품이 있는 경우 조사원 등록 안내 표시
	        if (projectProducts && projectProducts.length > 0) {
	            row.innerHTML = `<td colspan="${colSpan}" style="text-align: center; padding: 40px;">
	                <div style="color: #666; margin-bottom: 20px;">
	                    <h5>등록된 조사원이 없습니다.</h5>
	                    <p>조사원 등록을 진행해주세요.</p>
	                </div>
	                <button onclick="javascript:void(0)" class="btn btn-success pd-x-20 pd-y-8" id="register_member_btn">
	                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
	                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
	                        <circle cx="12" cy="7" r="4"></circle>
	                    </svg>
	                    <span>조사원 등록</span>
	                </button>
	            </td>`;
	        } else {
	            // 상품도 없는 경우 기본 메시지
	            row.innerHTML = `<td colspan="${colSpan}">검색 결과가 없습니다.</td>`;
	        }
	        
	        projTbl.appendChild(row);
	        
	        // 조사원 등록 버튼 이벤트 추가 (상품이 있는 경우에만)
	        if (projectProducts && projectProducts.length > 0) {
	            const registerBtn = document.getElementById('register_member_btn');
	            if (registerBtn) {
	                registerBtn.addEventListener('click', () => {
	                    go2page('./popup_prj_', 'popup', 'reg_acc', 900, 600, {"eventSeq": eventSeq});
	                });
	            }
	        }
	        
	        clearPagination();
	        return;
	    }
	
	    participants.forEach((participant, index) => {
		    const row = document.createElement('tr');
		    const rowNumber = (currentPage - 1) * pageSize + index + 1;
		    const inputId = `update-amount-${rowNumber}`;
		    const originalValue = participant.memberProductAmount || 0;
		    
		    // 원본값 저장
		    originalValues.set(participant.memberSeq, originalValue);
		    
		    // 조사원 정보 저장 (순번, 이름 포함)
		    memberInfoMap.set(participant.memberSeq, {
		        rowNumber: rowNumber,
		        staffName: participant.staffName || '',
		        staffId: participant.staffId || ''
		    });
		
		    // 권한에 따른 행 스타일 설정
		    const isAdmin = participant.authStatus && participant.authStatus !== 'E';
		    if (isAdmin) {
		        row.style.backgroundColor = '#ffe6e6'; // 연한 붉은색
		    }
		    
		    // 권한 표시 텍스트
		    let authDisplay = '';
		    if (participant.authStatus) {
		        switch(participant.authStatus) {
		            case 'A': authDisplay = '<small class="text-danger">[디버거]</small><br>'; break;
		            case 'B': authDisplay = '<small class="text-danger">[최고관리자]</small><br>'; break;
		            case 'C': authDisplay = '<small class="text-danger">[기업관리자]</small><br>'; break;
		            case 'D': authDisplay = '<small class="text-danger">[SV]</small><br>'; break;
		            case 'E': authDisplay = ''; break; // 조사원은 표시 안함
		            default: authDisplay = '';
		        }
		    }
		
		    // 기본 셀들 (순번, ID, 이름, 배정금액, 총 배정수량)
		    let rowHtml = `
		        <td>${rowNumber}</td>
		        <td>${authDisplay}${participant.staffId || ''}</td>
		        <td><a href="javascript:void(0)" data-id="user-name-detail">${participant.staffName || ''}</a></td>
		        <td style="width: 10%;">${formatNumber(participant.memberPoint || 0)}</td>
		        <td style="width: 10%;">${formatNumber(participant.totalMemberProductAmount || 0)}</td>
		    `;

		    if (projectProducts && projectProducts.length > 1) {
		        // 다중 상품인 경우 - 각 상품별로 배정/발송/잔여 수량 표시
		        if (participant.productDetails && participant.productDetails.length > 0) {
		            participant.productDetails.forEach((productDetail, productIndex) => {
		                const inputId = `update-amount-${rowNumber}-${productIndex}`;
		                rowHtml += `
		                    <td style="width: 5%;">
		                        <div class="d-flex" style="width:20%;">
		                            <input type="number" value="${productDetail.assignedAmount || 0}" 
		                                   data-id="${inputId}" 
		                                   data-memberseq="${participant.memberSeq}" 
		                                   data-productseq="${productDetail.productSeq}"
		                                   data-original="${productDetail.assignedAmount || 0}" min="0" />
		                        </div>
		                    </td>
		                    <td>${formatNumber(productDetail.sentAmount || 0)}</td>
		                    <td>${formatNumber(Math.max(0, (productDetail.assignedAmount || 0) - (productDetail.sentAmount || 0)))}</td>
		                `;
		            });
		        } else {
		            // 상품 상세 정보가 없는 경우 빈 셀들로 채움
		            projectProducts.forEach(() => {
		                rowHtml += `<td>0</td><td>0</td><td>0</td>`;
		            });
		        }
		    } else {
		        // 단일 상품인 경우 - productSeq 추가
		        const singleProductSeq = projectProducts && projectProducts.length > 0 ? projectProducts[0].productSeq : null;
		        rowHtml += `
		            <td style="width: 5%;">
		                <div class="d-flex" style="width:20%;">
		                    <input type="number" value="${originalValue}" 
		                           data-id="${inputId}" 
		                           data-memberseq="${participant.memberSeq}" 
		                           ${singleProductSeq ? `data-productseq="${singleProductSeq}"` : ''}
		                           data-original="${originalValue}" min="0" />
		                </div>
		            </td>
		            <td>${formatNumber(participant.memberSendAmount || 0)}</td>
		            <td>${formatNumber(Math.max(0, (participant.memberProductAmount || 0) - (participant.memberSendAmount || 0)))}</td>
		        `;
		    }

		    row.innerHTML = rowHtml;
		
		    projTbl.appendChild(row);
		});
		
		// 입력값 변경 이벤트 리스너 추가
		document.querySelectorAll('input[type="number"][data-memberseq]').forEach(input => {
		    input.addEventListener('input', handleInputChange);
		    input.addEventListener('change', handleInputChange);
		});
	
	    document.querySelectorAll('.update-btn').forEach(button => {
		    button.addEventListener('click', (event) => {
		        const buttonId = event.target.getAttribute('data-id');
		        const [action, field, rowNumber] = buttonId.split('-');
		
		        if (action === 'update') {
		            const input = document.querySelector(`input[data-id="${action}-${field}-${rowNumber}"]`);
		            const memberSeq = input ? input.getAttribute('data-memberseq') : null;
		            const updatedValue = input ? input.value : null;
		
		            if (updatedValue !== null && memberSeq && eventSeq) {
		                const body = {
		                    eventSeq: eventSeq,
		                    memberSeq: memberSeq
		                };
		                body[field === 'point' ? 'memberPoint' : 'memberProductAmount'] = updatedValue;
		
		                fetch("/api/admin/member/bem/update", {
		                    method: "PUT",
		                    headers: {
		                        "Content-Type": "application/json",
		                    },
		                    body: JSON.stringify(body)
		                })
		                .then(response => response.json())
		                .then((data) => {
		                    alert(data.msg);
		                    location.reload();
		                })
		                .catch((error) => {
		                    alert("서버와의 통신 중 오류가 발생했습니다.");
		                });
		            }
		        }
		    });
		});
	}
	
	// 입력값 변경 핸들러
	function handleInputChange(event) {
	    const input = event.target;
	    const memberSeq = parseInt(input.getAttribute('data-memberseq'));
	    const productSeq = parseInt(input.getAttribute('data-productseq'));
	    const newValue = parseInt(input.value) || 0;
	    const originalValue = parseInt(input.getAttribute('data-original')) || 0;
	    
	    // 멤버-상품 조합으로 고유 키 생성
	    const key = productSeq ? `${memberSeq}-${productSeq}` : memberSeq.toString();
	    
	    if (newValue !== originalValue) {
	        changedInputs.set(key, {
	            memberSeq: memberSeq,
	            productSeq: productSeq,
	            newAmount: newValue,
	            originalAmount: originalValue
	        });
	        input.style.backgroundColor = '#e8f4fd';
	    } else {
	        changedInputs.delete(key);
	        input.style.backgroundColor = '';
	    }
	    
	    // 변경된 입력값이 있으면 일괄 저장 버튼 활성화
	    updateBulkSaveButton();
	}
	
	// 일괄 저장 버튼 상태 업데이트 함수
	function updateBulkSaveButton() {
	    if (!bulkSaveBtn) return;
	    
	    if (changedInputs.size > 0) {
	        // 변경사항이 있으면 활성화
	        bulkSaveBtn.disabled = false;
	        bulkSaveBtn.className = 'btn btn-primary pd-x-20 pd-y-8';
	        bulkSaveBtn.querySelector('span').textContent = `변경내용 저장 (${changedInputs.size})`;
	    } else {
	        // 변경사항이 없으면 비활성화
	        bulkSaveBtn.disabled = true;
	        bulkSaveBtn.className = 'btn btn-secondary pd-x-20 pd-y-8';
	        bulkSaveBtn.querySelector('span').textContent = '변경내용 저장';
	    }
	}

    function updateProjectInfo(totalSendPoint, sendRemainPoint, eventName) {
        amountCnt.textContent = formatNumber(totalSendPoint || 0);
        balanceCnt.textContent = formatNumber(sendRemainPoint || 0);
        if (eventName && eventName.trim() !== "") {
            prjName.textContent = eventName;
        } else {
            prjName.textContent = "프로젝트명을 가져오지 못했습니다";
        }
    }

    function formatNumber(number) {
        return new Intl.NumberFormat('ko-KR').format(number);
    }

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
                    createPageItem(i, (i === currentPage) ? null : i,
                        extraClass, loadFunction));
            }

            pagination.appendChild(createPageItem('>',
                currentPage < totalPages ? currentPage + 1 : null, '',
                loadFunction));
            pagination.appendChild(createPageItem('>>',
                currentPage < totalPages ? totalPages : null, '',
                loadFunction));
        } else {
            const currentGroup = Math.floor((currentPage - 1) / groupSize);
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
                    createPageItem(i, (i === currentPage) ? null : i,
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

    function clearPagination() {
        const pagination = document.querySelector('#pagination');
        if (pagination) {
            pagination.innerHTML = '';
        }
    }

    document.querySelector('#projTbl').addEventListener('click', evt => {
        const link = evt.target.closest('a[data-id="user-name-detail"]');
        if (link) {
            const row = link.closest('tr');
            const staffIdCell = row.querySelector('td:nth-child(2)');
            const memberId = staffIdCell ? staffIdCell.textContent.trim() : '';

            window.location = `./user_detail.html?eventSeq=${encodeURIComponent(
                eventSeq)}&memberId=${encodeURIComponent(memberId)}`;
        }
    });

    // 일괄 저장 버튼 클릭 이벤트
    if (bulkSaveBtn) {
        bulkSaveBtn.addEventListener('click', handleBulkSave);
    }
    
    // 일괄 저장 처리 함수
    async function handleBulkSave() {
        // 비활성화된 상태에서는 실행하지 않음
        if (bulkSaveBtn.disabled) {
            return;
        }
        
        if (changedInputs.size === 0) {
            alert('변경된 항목이 없습니다.');
            return;
        }
        
        // 유효성 검사
        const validationResult = validateChanges();
        if (!validationResult.valid) {
            alert(validationResult.message);
            return;
        }
        
        if (!confirm(`${changedInputs.size}개의 배정수량을 수정하시겠습니까?`)) {
            return;
        }
        
        // 로딩 시작
        spinner();
        
        try {
            // 변경사항들을 준비 (조사원 정보와 함께)
            const updates = Array.from(changedInputs.entries()).map(([key, changeData]) => {
                const memberInfo = memberInfoMap.get(parseInt(changeData.memberSeq));
                const update = {
                    eventSeq: parseInt(eventSeq),
                    memberSeq: parseInt(changeData.memberSeq),
                    memberProductAmount: parseInt(changeData.newAmount),
                    // 프론트엔드에서 에러 메시지 표시용
                    _memberInfo: memberInfo
                };
                
                // 상품별 배정인 경우 productSeq 포함
                if (changeData.productSeq) {
                    update.productSeq = parseInt(changeData.productSeq);
                }
                
                return update;
            });
            
            // 일괄 업데이트 API 호출
            const response = await fetch("/api/admin/member/bem/bulk-update", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ updates: updates })
            });
            
            const result = await response.json();
            
            rmvSpinner();
            
            if (result.validFlag) {
                if (result.failCount > 0) {
                    // 실패한 항목이 있는 경우
                    let message = `${result.msg}\n\n`;
                    if (result.failureDetails && result.failureDetails.length > 0) {
                        message += "실패 상세:\n";
                        result.failureDetails.forEach(detail => {
                            const memberSeqMatch = detail.match(/Member (\d+):(.*)/);
                            if (memberSeqMatch) {
                                const memberSeq = parseInt(memberSeqMatch[1]);
                                const errorMsg = memberSeqMatch[2].trim();
                                const memberInfo = memberInfoMap.get(memberSeq);
                                
                                if (memberInfo) {
                                    message += `- ${memberInfo.rowNumber}번 ${memberInfo.staffName}(${memberInfo.staffId}): ${errorMsg}\n`;
                                } else {
                                    message += `- ${detail}\n`;
                                }
                            } else {
                                message += `- ${detail}\n`;
                            }
                        });
                    }
                    alert(message);
                } else {
                    // 모두 성공한 경우
                    alert(`${result.successCount}건의 배정수량이 성공적으로 수정되었습니다.`);
                }
                
                // 페이지 새로고침
                location.reload();
            } else {
                alert(result.msg || '일괄 저장에 실패했습니다.');
            }
            
        } catch (error) {
            rmvSpinner();
            alert('일괄 저장 중 오류가 발생했습니다: ' + error.message);
        }
    }
    
    // 유효성 검사 함수
    function validateChanges() {
        // 음수 값 체크
        for (const [key, changeData] of changedInputs) {
            if (changeData.newAmount < 0) {
                return {
                    valid: false,
                    message: '배정수량은 0 이상이어야 합니다.'
                };
            }
        }
        
        return { valid: true };
    }

    // 초기 데이터 로드
    fetchProjectParticipants(currentPage);
    
    // '등록된 상품' 버튼 클릭
    document.getElementById('reg_goods').addEventListener('click', () => {
		go2page('./popup_prj_', 'popup', 'reg_goods', 900, 600, {"eventSeq": eventSeq});
	});
	
	// '조사원 추가/제거' 버튼 클릭'
	document.getElementById('reg_acc').addEventListener('click', () => {
		go2page('./popup_prj_', 'popup', 'reg_acc', 900, 600, {"eventSeq": eventSeq});
	});
});