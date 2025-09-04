// 로그아웃
function logOut(type) {
	let confirmFlag = true;
	
	if (type !== 'B'){
		if (!confirm('로그아웃 하시겠습니까?')){
			confirmFlag = false;
		}	
	}
	
    if (confirmFlag) {
		const currentPath = window.location.pathname;
		
        fetch('/api/common/login/logout', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
				uri: currentPath 
			}),
        })
        .then((response) => {
            if (!response.ok && type !== 'B') {
                return response.json().then((data) => {
                	switch (data.sysMsgCode) {
	                	case 'login.0013' :
	                		window.location=data.targetPage;
							throw new Error(data.msg || 'Unknown error');
	               		default :
	               			throw new Error(data.msg || 'Unknown error');
                	}
                });
            }
            return response.json();
        })
        .then((data) => {
			if (type !== 'B' && data.sysMsgCode === 'login.0012') {
				alert(data.msg);
            	window.location=data.targetPage;
			}
        })
        .catch((error) => {
			if (type !== 'B') {
            	alert(error.message);
            }
        });
    }
}

function go2page(pName, data, pName2, custW, custH, options = {} ){

    if(data && data ==='popup'){
		const queryParams = new URLSearchParams(options).toString();
		
        switch(true){

            case pName.startsWith('./popup_acc_'):

                let width = 568;
                let height = 304;
                if (pName === './popup_acc_upload') {
				    height = 440;
				}
                let left = (window.screen.width / 2) - (width / 2);
                let top = (window.screen.height / 2) - (height / 2);

                let popup = window.open(
                    pName+'.html',
                    '일괄등록',
                    `width=${width},height=${height},top=${top},left=${left},resizable,scrollbars`
                );
                break;
                
            case pName.startsWith('./popup_comp_'):
                let width2 = 568;
                let height2 = 280;
                let left2 = (window.screen.width / 2) - (width2 / 2);
                let top2 = (window.screen.height / 2) - (height2 / 2);

                if(pName && !pName2) {
                    window.open(
                        pName+'.html',
                        '고객사 등록',
                        `width=${width2},height=${height2},top=${top2},left=${left2},resizable,scrollbars`
                    );
                } else if (pName && pName2) {

                    if(custW&&custH){
                        width2 = custW;
                        height2 = custH;
                        left2 = (window.screen.width / 2) - (width2 / 2);
                        top2 = (window.screen.height / 2) - (height2 / 2);
                    }

                    window.open(
                        pName + pName2 + '.html?' + queryParams,
                        '고객사 등록',
                        `width=${width2},height=${height2},top=${top2},left=${left2},resizable,scrollbars`
                    );
                }
                
                break;

            case pName.startsWith('./popup_goods_'):
                let width3 = 640;
                let height3 = 480;
                let left3 = (window.screen.width / 2) - (width3 / 2);
                let top3 = (window.screen.height / 2) - (height3 / 2);

                window.open(
                    pName,
                    '상품 등록',
                    `width=${width3},height=${height3},top=${top3},left=${left3},resizable,scrollbars`
                );

                break;
            
            case pName.startsWith('./popup_prj_'):
                let custL = (window.screen.width / 2) - (custW / 2);
                let custT = (window.screen.height / 2) - (custH / 2);
                if(pName2 === 'reg_goods'){
                    window.open(
                        pName+pName2+'.html?'+queryParams,
                        '프로젝트 상품 등록',
                        `width=${custW},height=${custH},top=${custT},left=${custL},resizable,scrollbars`
                    );
                } else if (pName2 === 'reg_acc' && queryParams) {
                    window.open(
                        pName+pName2+'.html?'+queryParams,
                        '프로젝트 조사원 등록',
                        `width=${custW},height=${custH},top=${custT},left=${custL},resizable,scrollbars`
                    );
                }

            break;

        }
        return false;
    } else if (data === 'page') {
        const queryParams = new URLSearchParams(options).toString();
        console.log(queryParams);
        window.location = pName + '.html?' + queryParams;
        return;
    }
    window.location = pName+".html";
}

function onlyNumbers(val){
    val.value = val.value.replace(/[^0-9]/g, '');
}

async function getUserRole() {
    try {
        const response = await fetch('/api/common/auth/get-role', {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();
        if (response.ok) {
            return data.role;
        } else {
            console.error('Failed to get user role');
            return null;
        }
    } catch (error) {
        console.error('Error fetching user role:', error);
        return null;
    }
}

// 2024-12-20 spinner, remove spinner
function spinner (){
    const skyWaveWrap = document.createElement('div');
    skyWaveWrap.innerHTML = `
      <div class="sky-wave">
        ${Array.from({ length: 5 }, (_, i) => `<div class="sky-rect sky-rect${i + 1}"></div>`).join('')}
      </div>
      <div class="sky-bg"></div>
    `;
    
    document.body.appendChild(skyWaveWrap);
    skyWaveWrap.className = 'sky-wave-wrap';

    document.body.classList.add('no-scroll');
    document.querySelector('.sky-wave-wrap').style.display = 'flex';
    
}
  
function rmvSpinner() {
    document.body.classList.remove('no-scroll');
    const spinner = document.querySelector('.sky-wave-wrap');
    if (spinner) {
        spinner.remove();
    }
}

/*
// 브라우저 종료 시 자동 로그아웃 처리
window.addEventListener('beforeunload', function(event) {
    // Navigator.sendBeacon을 사용하여 확실한 로그아웃 요청 전송
    if (navigator.sendBeacon) {
        const formData = new FormData();
        formData.append('uri', window.location.pathname);
        navigator.sendBeacon('/api/common/login/logout', formData);
    } else {
        // sendBeacon을 지원하지 않는 브라우저의 경우 동기 요청
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/common/login/logout', false);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.send(JSON.stringify({ uri: window.location.pathname }));
    }
});

// 하트비트 메커니즘 - 2분 간격으로 세션 상태 체크
let heartbeatInterval;

function startHeartbeat() {
    // 2분(120초) 간격으로 하트비트 전송
    heartbeatInterval = setInterval(function() {
        fetch('/api/common/auth/heartbeat', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            }
        })
        .then(response => {
            if (!response.ok) {
                // 세션이 만료되었거나 유효하지 않은 경우
                clearInterval(heartbeatInterval);
                alert('세션이 만료되었습니다. 다시 로그인해주세요.');
                window.location.href = '/user/signin.html';
            }
        })
        .catch(error => {
            console.error('Heartbeat failed:', error);
        });
    }, 120000); // 2분 = 120,000ms
}

function stopHeartbeat() {
    if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
        heartbeatInterval = null;
    }
}

// 페이지 로드 시 활동 체크 시작
document.addEventListener('DOMContentLoaded', function() {
    // 로그인 페이지가 아닌 경우에만 활동 체크 시작
    const currentPath = window.location.pathname;
    if (!currentPath.includes('signin.html') && !currentPath.includes('index.html')) {
        startHeartbeat();
    }
});

// 페이지 언로드 시 활동 체크 정지
window.addEventListener('unload', function() {
    stopHeartbeat();
});
*/