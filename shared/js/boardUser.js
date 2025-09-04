let currentPage = 1;
const pageSize = 10;

// productSeq
let prdId = null;

let poliTxt;

document.addEventListener('DOMContentLoaded', function () {
    const isFirstLogin = sessionStorage.getItem('isFirstLogin');
    if (isFirstLogin === 'true') {
        firstModal();
    }

    // URL 파라미터 분석
    const params = new URLSearchParams(window.location.search);
    const eventSeq = params.get('eventSeq');

    // goodList.html 페이지인지 확인
    if (document.querySelector('#goodsList') && eventSeq) {
        // 상품 리스트 페이지
        loadAndRenderRewards(eventSeq, currentPage, pageSize);
    } else if (document.querySelector('#goodsTbl')) {
        // 이벤트 목록 페이지
        loadAndRenderEvents(currentPage, pageSize);
    }
});

async function loadAndRenderEvents(page, size) {
    try {
        const response = await fetch(
            `/api/staff/attended/event?page=${page}&size=${size}`, {
                method: 'GET',
                headers: {'Content-Type': 'application/json'}
            });

        if (!response.ok) {
            throw new Error('네트워크 응답에 문제가 있습니다.');
        }

        const data = await response.json();

        const userNameEl = document.getElementById('userName');
        const userPayEl = document.getElementById('userPay');

        if (userNameEl && data.userName) {
            userNameEl.textContent = data.userName;
        }

        if (userPayEl && data.sumPoint !== undefined) {
            userPayEl.textContent = Number(data.sumPoint).toLocaleString();
        }

        renderEventTable(data.events);

        let totalCount = data.totalCount;
        if (page === 1 && data.events.length < size) {
            totalCount = data.events.length;
        }

        if (typeof totalCount === 'number') {
            updatePagination(page, size, totalCount, loadAndRenderEvents);
        }
    } catch (error) {
        console.error('이벤트 로딩 중 에러 발생:', error);
    }
}

function renderEventTable(events) {
    const tbody = document.querySelector('#goodsTbl tbody');
    tbody.innerHTML = '';

    if (events && events.length > 0) {
        events.forEach(eventObj => {
            const {
                projectName,
                projectManagerName,
                memberPoint,
                memberProductAmount,
                memberUsedPoint,
                eventSeq
            } = eventObj;

            const tr = document.createElement('tr');

            // 2025-03-04 mod
            /*
            tr.addEventListener('click', () => {
                window.location = `./goodList.html?eventSeq=${eventSeq}`;
            });
            */

            // Show random SV name if multiple names exist
            const displaySvName = projectManagerName && projectManagerName.trim() 
                ? (() => {
                    const names = projectManagerName.split(',').map(name => name.split('/')[0].trim()).filter(name => name);
                    return names.length > 0 ? names[Math.floor(Math.random() * names.length)] : '-';
                })()
                : '-';

            tr.innerHTML = `
	          <td class="project-name">${projectName}</td>
	          <td class="project-manager-mame">${displaySvName}</td>
	          <td>${(memberPoint ?? 0).toLocaleString()}</td>
	          <td>${memberProductAmount ?? 0}</td>
	          <td>${(memberUsedPoint ?? 0).toLocaleString()}</td>
	        `;

            tr.addEventListener('click', () => {
			    let nextRow = tr.nextElementSibling;
			
			    if (nextRow && nextRow.classList.contains("child")) {
			        nextRow.remove();
			    } else {
			        tr.insertAdjacentHTML("afterend", `
			            <tr class="child">
			                <td colspan="5">
			                    <ul class="list-style-type-none mg-b-0 pd-0">
			                        <li>
			                            <a href="./goodList.html?eventSeq=${eventSeq}" class="btn btn-outline-primary">상품발송</a>
			                            <a href="./giftSendingHistory.html?eventSeq=${eventSeq}" class="btn btn-outline-dark">이력조회</a>
			                        </li>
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
        tr.innerHTML = '<td colspan="5">참여한 이벤트가 없습니다. 관리자에게 문의하세요.</td>';
        tbody.appendChild(tr);
    }
}

async function loadAndRenderRewards(eventSeq, page, size) {
    try {
        const response = await fetch(
            `/api/staff/event/${eventSeq}/rewards?page=${page}&size=${size}`, {
                method: 'GET',
                headers: {'Content-Type': 'application/json'}
            });

        if (!response.ok) {
            throw new Error('네트워크 응답에 문제가 있습니다.');
        }

        const data = await response.json();

        const userNameEl = document.getElementById('userName');
        const userPayEl = document.getElementById('userPay');

        if (userNameEl && data.userName) {
            userNameEl.textContent = data.userName;
        }

        if (userPayEl && data.sumPoint !== undefined) {
            userPayEl.textContent = Number(data.sumPoint).toLocaleString();
        }

        renderRewards(data.rewards);

        if (typeof data.totalCount === 'number') {
            updatePagination(page, size, data.totalCount,
                (p, s) => loadAndRenderRewards(eventSeq, p, s));
        }

        data.policyText?poliTxt=data.policyText:'';

    } catch (error) {
        console.error('리워드 로딩 중 에러 발생:', error);
    }
}

function renderRewards(rewards) {
    const goodsListEl = document.querySelector('#goodsList');
    goodsListEl.innerHTML = '';

    if (rewards && rewards.length > 0) {
        rewards.forEach(reward => {
            const {
                seq,
                resGoodsNm,
                resTotalPrice,
                resGoodsImg
            } = reward;

            const div = document.createElement('div');
            div.className = 'col-lg-3 col-xl-2 col-sm-4 col-6 mg-t-20 mg-sm-t-0 goods-group';
            div.setAttribute('data-id', seq);

            // 필요한 다른 값들(resGoodsImg, etc.)도 사용 가능
            div.innerHTML = `
                <div class="tx-center pd-y-15 pd-x-10">
                    <img src="${resGoodsImg}" class="img-fluid" alt="">
                    <h4 class="mg-y-5 tx-inverse tx-bold mg-b-0 tx-1r">${resGoodsNm}</h4>
                    <span class="tx-12 tx-danger">&#8361;</span>
                    <span class="tx-12 tx-danger">${resTotalPrice.toLocaleString()}</span>
                    <a href="javascript:void(0)" class="mg-y-10 mg-x-20 btn btn-secondary btn-oblong pd-x-10 pd-y-8 tx-uppercase d-block">발송</a>
                </div>
            `;

            goodsListEl.appendChild(div);
        });
    } else {
        goodsListEl.innerHTML = '<p>선택가능한 상품이 없습니다. 관리자에게 문의하세요.</p>';
    }

    // 발송 버튼 이벤트 바인딩
    if (document.querySelector('#goodsList')) {
        document.querySelectorAll('#goodsList .btn').forEach(sendBtn => {
            sendBtn.addEventListener('click', event => {
                const goodsEl = event.target.closest('.goods-group');
                prdId = goodsEl.getAttribute('data-id');
                let goodsName = goodsEl.querySelector('h4').textContent;

                if (!confirm(goodsName + '을(를) 선택하셨습니다. 발송하시겠습니까?')) {
                    return false;
                }

                consentInfoModal();

                poliTxt?document.querySelector("#modaldemo1 p.mg-b-5").innerHTML = poliTxt.replace(/\n/g, "<br>"):'';

                console.log(`발송 요청 상품코드 : ${prdId}`);
                console.log('suc');
            });
        });
    }
}

// 페이지 이동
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

function consentInfoModal() {
    $(function () {
        var effect = $(this).attr('data-effect');
        $('#modaldemo1').addClass(effect);
        $('#modaldemo1').modal('show');
    });
    console.log('~수집동의');
}

document.querySelector('#consentBtn')?.addEventListener('click', function () {
    nextConsentModal();
});
document.querySelector('#lastConsentBtn')?.addEventListener('click',
    function () {

        let inputs = document.querySelectorAll(
            '#modaldemo2 .form-group .form-control');
        let phoneNumbers = Array.from(inputs).map(input => input.value.trim());
        
        if (phoneNumbers.some(num => num === '')) {
            showErrorModal('번호를 모두 입력해주세요.');
            return;
        }
        
        let phoneLength = phoneNumbers.join('').length;
        if (phoneLength !== 11 && phoneLength !== 12) {
            showErrorModal('잘못된 입력입니다. 입력한 번호를 다시 확인해주세요.');
            return;
        }
        
        const params = new URLSearchParams(window.location.search);
    	const eventSeq = params.get('eventSeq');
    
        const consentBtn = document.querySelector('#consentBtn');
    	const policyTextStatus = consentBtn?.getAttribute('data-policyTextStatus');

        if (!prdId) {
			showErrorModal("상품 정보가 없습니다.");
		}

        const fullPhoneNumber = phoneNumbers.join('-');
        const fullPhoneNumberNoDash = phoneNumbers.join('');
        const userName = document.querySelector('#userName')?.textContent.trim() || '?';

        if (confirm(
            `${userName}님 입력하신 번호 ${fullPhoneNumber}가 맞나요?\r\n(잘못된 번호로 기재할 경우 재발송 불가)`)) {
				spinner();
				
				fetch('/api/send/cpn', {
			        method: 'POST',
			        headers: {
			            'Content-Type': 'application/json',
			        },
			        body: JSON.stringify({
			            eventSeq: eventSeq,
			            productSeq: prdId,
			            reqPhoneNo: fullPhoneNumberNoDash,
			            policyTextStatus: policyTextStatus
			        }),
			    })
		        .then((response) => {
	                if (!response.ok) {
	                    return response.json().then((data) => {
	                        throw new Error(data.msg || 'Unknown error');
	                    });
	                }
	                return response.json();
	            })
		        .then((data) => {
		        	if (data.validFlag) {
		        		showSuccessModal(data.msg || '쿠폰이 성공적으로 발송되었습니다.');
		        	} else {
		        		showErrorModal(data.msg || '쿠폰 발송에 실패했습니다.');
		        	}
		        })
		        .catch((error) => {
	                console.error('Error:', error);
	                showErrorModal(error.message);
	            })
	            .finally(() => {
		        	rmvSpinner();
    			});
        } else {
            return false;
        }
    });

function nextConsentModal() {
	consentBtn.setAttribute('data-policyTextStatus', 'Y');
    const effect = $(this).attr('data-effect');
    $('#modaldemo2').addClass(effect);
    $('#modaldemo2').modal('show');
}

function limitLength(input, maxLength) {
    input.value = input.value.replace(/[^0-9]/g, '');
    if (input.value.length > maxLength) {
        input.value = input.value.substring(0, maxLength);
    }
}

function showErrorModal(message) {
    $('#errorMessage').text(message);
    $('#errorModal').modal('show');
}

function showSuccessModal(message) {
    $('#successMessage').text(message);
    $('#successModal').modal('show');
}