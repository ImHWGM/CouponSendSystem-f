document.addEventListener('DOMContentLoaded', function () {
    const urlParams = new URLSearchParams(window.location.search);
    const eventSeq = urlParams.get('eventSeq');

    if (!eventSeq) {
        alert('URL에 eventSeq가 포함되어 있지 않습니다.');
        return;
    }

    fetchEventData(eventSeq);
    fetchProjectProducts(eventSeq);

    const saveButton = document.getElementById('saveButton');
    if (saveButton) {
        saveButton.addEventListener('click', function () {
            handleSave(eventSeq);
        });
    }

    if (eventSeq) {
        const prjDetailLink = document.getElementById('prjDetailLink');
        if (prjDetailLink) {
            prjDetailLink.href = `./prj_detail.html?eventSeq=${encodeURIComponent(
                eventSeq)}`;
        }
    }
});

function fetchEventData(eventSeq) {
    fetch(`/api/admin/event/${eventSeq}/select`)
    .then(response => response.json())
    .then(data => {
        if (data.validFlag) {
            populateFormFields(data);
        } else {
            alert(`에러: ${data.sysMsgCode || '이벤트 데이터를 가져오는 데 실패했습니다.'}`);
        }
    })
    .catch(error => {
        console.error('이벤트 데이터 가져오기 오류:', error);
        alert('이벤트 데이터를 가져오는 중 오류가 발생했습니다.');
    });
}

function populateFormFields(data) {
    currentEventData = data; // 전역 변수에 저장
    
    const prjNameInput = document.getElementById('newPrjName');
    if (prjNameInput) {
        prjNameInput.value = data.eventName || '';
    }

    const prjDateA = document.getElementById('newPrjDateA');
    const prjDateB = document.getElementById('newPrjDateB');
    if (prjDateA) {
        prjDateA.value = formatDate(data.periodStart);
    }
    if (prjDateB) {
        prjDateB.value = formatDate(data.periodEnd);
    }

	const newPrjTitle = document.getElementById('newPrjTitle');
	if (newPrjTitle) {
		newPrjTitle.value = data.title;
	}
    const newPrjMessage = document.getElementById('newPrjMessage');
	if (newPrjMessage) {
		newPrjMessage.value = data.message;
	}
    const consentY = document.getElementById('newPrjConsentY');
    const consentN = document.getElementById('newPrjConsentN');
    const consentTxt = document.getElementById('newPrjConsentTxt');

    if (data.policyTextStatus === 'Y') {
        if (consentY) {
            consentY.checked = true;
        }
        if (consentTxt) {
            consentTxt.value = data.policyText || '';
            consentTxt.classList.remove('d-none');
        }
    } else {
        if (consentN) {
            consentN.checked = true;
        }
        if (consentTxt) {
            consentTxt.value = '';
            consentTxt.classList.add('d-none');
        }
    }

    // 총 배정 정보는 현재 상품별 설정 후 계산되므로 초기화만
    const totalPrjAmount = document.getElementById('totalPrjAmount');
    const totalPrjQuantity = document.getElementById('totalPrjQuantity');
    if (totalPrjAmount) {
        totalPrjAmount.value = formatNumber(data.point || 0);
    }
    if (totalPrjQuantity) {
        totalPrjQuantity.value = formatNumber(data.productAmount || 0);
    }
}

function formatDate(dateString) {
    if (!dateString) {
        return '';
    }
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = (`0${date.getMonth() + 1}`).slice(-2);
    const day = (`0${date.getDate()}`).slice(-2);
    const hours = (`0${date.getHours()}`).slice(-2);
    const minutes = (`0${date.getMinutes()}`).slice(-2);
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatNumber(numberString) {
    return numberString ? numberString.toString().replace(
        /\B(?=(\d{3})+(?!\d))/g, ",") : '';
}

document.querySelectorAll('input[name="consent-collect"]').forEach(rdo => {
    rdo.addEventListener('click', evt => {
        let val = rdo.nextElementSibling.textContent.trim();
        if (val === '미사용') {
            document.querySelector('#newPrjConsentTxt').classList.add('d-none');
        } else if (val === '사용') {
            document.querySelector('#newPrjConsentTxt').classList.remove(
                'd-none');
        }
    });
});

function handleSave(eventSeq) {
    const eventName = document.getElementById('newPrjName').value.trim();
    const title = document.getElementById('newPrjTitle').value.trim();
    const message = document.getElementById('newPrjMessage').value.trim();
    const periodStart = document.getElementById('newPrjDateA').value;
    const periodEnd = document.getElementById('newPrjDateB').value;
    const consentCollectElement = document.querySelector(
        'input[name="consent-collect"]:checked');
    const consentCollect = consentCollectElement
        ? consentCollectElement.nextElementSibling.textContent.trim() : '미사용';
    const policyText = document.getElementById('newPrjConsentTxt').value.trim();
    
    // 총 배정금액과 수량 가져오기
    const totalAmountStr = document.getElementById('totalPrjAmount').value.replace(/,/g, '');
    const totalQuantityStr = document.getElementById('totalPrjQuantity').value.replace(/,/g, '');
    
    const totalAmount = parseInt(totalAmountStr) || 0;
    const totalQuantity = parseInt(totalQuantityStr) || 0;

    // 기본 정보 유효성 검사
    if (!eventName) {
        alert('프로젝트명을 입력해주세요.');
        return;
    }
    if (!title) {
        alert('MMS제목을 입력해주세요.');
        return;
    }
    if (!message) {
        alert('전송메시지를 입력해주세요.');
        return;
    }
    if (!periodStart || !periodEnd) {
        alert('프로젝트 기간을 모두 입력해주세요.');
        return;
    }
    if (new Date(periodStart) > new Date(periodEnd)) {
        alert('프로젝트 시작일이 종료일보다 이후일 수 없습니다.');
        return;
    }
    if (consentCollect === '사용' && !policyText) {
        alert('개인정보 수집문구를 입력해주세요.');
        return;
    }

    // 품목별 배정 정보 수집 및 검증
    const productAllocations = [];
    let hasValidAllocation = false;
    
    document.querySelectorAll('.product-quantity-input').forEach(input => {
        const productSeq = parseInt(input.getAttribute('data-product-seq'));
        const quantity = parseInt(input.value) || 0;
        const price = parseInt(input.getAttribute('data-product-price')) || 0;
        
        if (quantity > 0) {
            hasValidAllocation = true;
            productAllocations.push({
                productSeq: productSeq,
                quantity: quantity,
                price: price,
                amount: quantity * price
            });
        }
    });
    
    if (!hasValidAllocation) {
        alert('최소 한 개 상품에 대해 배정수량을 입력해주세요.');
        return;
    }

    // 이벤트 기본 정보 업데이트
    const eventDTO = {
        seq: parseInt(eventSeq),
        eventName: eventName,
        title: title,
        message: message,
        periodStart: periodStart,
        periodEnd: periodEnd,
        policyTextStatus: consentCollect === '사용' ? 'Y' : 'N',
        policyText: consentCollect === '사용' ? policyText : '',
        point: totalAmount,
        productAmount: totalQuantity
    };

    // 이벤트 기본 정보 업데이트
    fetch(`/api/admin/event/update`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(eventDTO)
    })
    .then((response) => {
		if (!response.ok) {
			return response.json().then((data) => {
				switch (data.sysMsgCode) {
					case 'event.0025' :
						location.reload();
						throw new Error(data.msg || 'Unknown error');
						break;
					default :
						throw new Error(data.msg || 'Unknown error');
				}
			});
		}
		return response.json();
	})
    .then(data => {
        if (data.validFlag) {
            // 품목별 배정 수량 업데이트
            return updateProductQuantities(eventSeq, productAllocations);
        } else {
            throw new Error(data.msg || '프로젝트 정보를 업데이트하는 데 실패했습니다.');
        }
    })
    .then(() => {
        alert('프로젝트 정보가 성공적으로 업데이트되었습니다.');
        location.reload();
    })
    .catch(error => {
        alert(error.message);
    });
}

function updateProductQuantities(eventSeq, productAllocations) {
    const productQuantities = {};
    
    // productAllocations 배열을 productQuantities 객체로 변환
    productAllocations.forEach(allocation => {
        productQuantities[allocation.productSeq] = allocation.quantity;
    });

    return fetch(`/api/admin/event/${eventSeq}/products/quantities`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(productQuantities)
    })
    .then(response => response.json())
    .then(data => {
        if (!data.validFlag) {
            throw new Error(data.msg || '품목별 수량 업데이트에 실패했습니다.');
        }
        return data;
    });
}

// 전역 변수로 상품 정보와 현재 설정값들을 저장
let projectProducts = [];
let currentEventData = null;
let pricesLoaded = 0;
let initialDataLoaded = false;

function fetchProjectProducts(eventSeq) {
    fetch(`/api/admin/project/detail/${eventSeq}/products`)
    .then(response => response.json())
    .then(data => {
        if (data.validFlag && data.projectProducts) {
            projectProducts = data.projectProducts;
            renderProductAllocationUI();
        } else {
            console.warn('상품 정보를 가져올 수 없습니다:', data.msg);
            // 상품이 없는 경우 기본 UI 표시
            renderEmptyProductMessage();
        }
    })
    .catch(error => {
        console.error('상품 정보 가져오기 오류:', error);
        renderEmptyProductMessage();
    });
}

function renderEmptyProductMessage() {
    const productList = document.getElementById('productAllocationList');
    if (productList) {
        productList.innerHTML = `
            <div class="alert alert-info">
                <p class="mg-b-0">프로젝트에 등록된 상품이 없습니다.</p>
                <p class="mg-b-0">먼저 프로젝트 상세 페이지에서 상품을 등록해주세요.</p>
            </div>
        `;
    }
}

function renderProductAllocationUI() {
    const productList = document.getElementById('productAllocationList');
    if (!productList || !projectProducts || projectProducts.length === 0) {
        renderEmptyProductMessage();
        return;
    }

    let html = '';
    
    projectProducts.forEach((product, index) => {
        html += `
            <div class="product-allocation-item border pd-20 mg-b-15">
                <div class="row">
                    <div class="col-lg-6">
                        <h6 class="mg-b-15">${product.productName} (${product.productCode})</h6>
                    </div>
                </div>
                
                <div class="row">
                    <div class="col-lg-4">
                        <label class="form-control-label">배정수량</label>
                        <input type="number" 
                               id="productQuantity_${product.productSeq}" 
                               class="form-control product-quantity-input" 
                               data-product-seq="${product.productSeq}"
                               data-product-price="0"
                               min="0" 
                               value="0">
                    </div>
                    <div class="col-lg-4">
                        <label class="form-control-label">단가</label>
                        <input type="text" 
                               id="productPrice_${product.productSeq}" 
                               class="form-control" 
                               readonly 
                               value="조회 중...">
                    </div>
                    <div class="col-lg-4">
                        <label class="form-control-label">배정금액</label>
                        <input type="text" 
                               id="productAmount_${product.productSeq}" 
                               class="form-control" 
                               readonly 
                               value="0">
                    </div>
                </div>
            </div>
        `;
    });

    productList.innerHTML = html;
    
    // 상품 단가 정보 조회
    fetchProductPrices();
    
    // 수량 입력 이벤트 리스너 추가
    document.querySelectorAll('.product-quantity-input').forEach(input => {
        input.addEventListener('input', calculateProductAmount);
        input.addEventListener('change', calculateTotals);
    });
}

function fetchProductPrices() {
    pricesLoaded = 0;
    initialDataLoaded = false;
    
    projectProducts.forEach(product => {
        fetch(`/api/admin/product/${product.productSeq}/price`)
        .then(response => response.json())
        .then(data => {
            if (data.validFlag && data.price !== undefined) {
                const priceInput = document.getElementById(`productPrice_${product.productSeq}`);
                const quantityInput = document.getElementById(`productQuantity_${product.productSeq}`);
                
                if (priceInput) {
                    priceInput.value = formatNumber(data.price);
                }
                if (quantityInput) {
                    quantityInput.setAttribute('data-product-price', data.price);
                }
                
                calculateProductAmount({ target: quantityInput });
            } else {
                // 기본값 설정
                const priceInput = document.getElementById(`productPrice_${product.productSeq}`);
                if (priceInput) {
                    priceInput.value = '0';
                }
            }
            
            // 상품 가격 로드 완료 카운트 증가
            pricesLoaded++;
            
            // 모든 상품의 단가 로드가 완료되고, 아직 초기 데이터를 로드하지 않았다면 실행
            if (pricesLoaded === projectProducts.length && !initialDataLoaded) {
                initialDataLoaded = true;
                loadCurrentProductAllocations();
            }
        })
        .catch(error => {
            console.error(`상품 ${product.productSeq} 단가 조회 오류:`, error);
            const priceInput = document.getElementById(`productPrice_${product.productSeq}`);
            if (priceInput) {
                priceInput.value = '0';
            }
            
            // 오류가 발생해도 카운트 증가
            pricesLoaded++;
            
            // 모든 상품의 단가 로드가 완료되고, 아직 초기 데이터를 로드하지 않았다면 실행
            if (pricesLoaded === projectProducts.length && !initialDataLoaded) {
                initialDataLoaded = true;
                loadCurrentProductAllocations();
            }
        });
    });
}

function loadCurrentProductAllocations() {
    if (!currentEventData || !projectProducts) return;
    
    // 데이터베이스에서 조회한 품목별 수량(quantity)을 사용
    projectProducts.forEach((product, index) => {
        const quantityInput = document.getElementById(`productQuantity_${product.productSeq}`);
        if (quantityInput) {
            // 데이터베이스에서 조회한 quantity 값 사용
            const savedQuantity = product.quantity || 0;
            quantityInput.value = savedQuantity;
            calculateProductAmount({ target: quantityInput });
        }
    });
    
    // 총계 재계산
    calculateTotals();
}

function calculateProductAmount(event) {
    const input = event.target;
    const productSeq = input.getAttribute('data-product-seq');
    const price = parseInt(input.getAttribute('data-product-price')) || 0;
    const quantity = parseInt(input.value) || 0;
    const amount = price * quantity;
    
    const amountInput = document.getElementById(`productAmount_${productSeq}`);
    if (amountInput) {
        amountInput.value = formatNumber(amount);
    }
}

function calculateTotals() {
    let totalQuantity = 0;
    let totalAmount = 0;
    
    document.querySelectorAll('.product-quantity-input').forEach(input => {
        const quantity = parseInt(input.value) || 0;
        const price = parseInt(input.getAttribute('data-product-price')) || 0;
        
        totalQuantity += quantity;
        totalAmount += (quantity * price);
    });
    
    const totalQuantityInput = document.getElementById('totalPrjQuantity');
    const totalAmountInput = document.getElementById('totalPrjAmount');
    
    if (totalQuantityInput) {
        totalQuantityInput.value = formatNumber(totalQuantity);
    }
    if (totalAmountInput) {
        totalAmountInput.value = formatNumber(totalAmount);
    }
}


