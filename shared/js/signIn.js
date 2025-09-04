function debounce(func, wait) {
    let timeout;
    return function (...args) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), wait);
    };
}

//const mailAuth = document.getElementById("mailAuth");
//const pwShort = document.getElementById("pwShort");
//const pwShortChk = document.getElementById("pwShortChk");
const sendVerif = document.getElementById("sendVerif");
const authGroup = document.querySelector(".auth-group");
//const authGroup2 = document.querySelector(".auth-group2");
const memberId = document.querySelector('#memberId');
const emplyPass = document.querySelector('#emplyPass');
const loginBtn = document.querySelector('#loginBtn');
const debouncedHandleLogin = debounce(handleLogin, 1000);

// 입력 필드 이벤트 리스너 설정
memberId.addEventListener('input', checkFields);
emplyPass.addEventListener('input', checkFields);

function checkFields() {
    const memberIdVal = memberId.value.trim();
    const emplyPassVal = emplyPass.value.trim();

    if (memberIdVal !== "" && emplyPassVal !== "") {
        loginBtn.classList.remove("disabled");
    } else {
        loginBtn.classList.add("disabled");
    }
}

// 로그인 및 이메일 인증 처리 함수
async function handleLogin() {
    spinner();
    if (loginBtn.classList.contains("disabled")) {
        return;
    }

	const urlParams = new URLSearchParams(window.location.search);
	const corpCode = urlParams.get('corpCode');

    const loginData = {
        memberId: memberId.value.trim(),
        password: emplyPass.value.trim(),
        corpCode: corpCode
    };

//    // 이메일 인증 모드일 경우
//    if (authGroup.classList.contains("active")) {
//        const mailAuthValue = mailAuth.value.trim();
//        if (!mailAuthValue) {
//            rmvSpinner();
//            alert('이메일 인증코드를 입력해주세요');
//            return;
//        }
//
//        let verifyData = {
//            memberId: memberId.value.trim(),
//            emailCode: mailAuthValue
//        };
//
//        try {
//            const isAdmin = window.location.pathname.includes('/admin/');
//            const endpoint = '/api/common/login/verify/bl';
//
//            const response = await fetch(endpoint, {
//                method: 'POST',
//                headers: { 'Content-Type': 'application/json' },
//                body: JSON.stringify(verifyData)
//            });
//
//            const responseData = await response.json();
//
//            if (response.ok && responseData.sysMsgCode === 'login.0000') {
//                rmvSpinner();
//                // 인증 성공 후 로그인 완료
//                const nic = isAdmin ? 'admin' : 'user';
//                window.location.href = `../${nic}/board.html`;
//            } else if (
//                response.ok && responseData.sysMsgCode === 'login.0100') {
//                rmvSpinner();
//                // 첫 로그인 시나리오
//                sessionStorage.setItem('isFirstLogin', 'true');
//                const nic = isAdmin ? 'admin' : 'user';
//                window.location.href = `../${nic}/board.html`;
//            } else {
//                rmvSpinner();
//                alert(responseData.msg || '인증 처리 중 오류가 발생했습니다.');
//            }
//        } catch (error) {
//            rmvSpinner();
//            console.error('인증 에러:', error);
//            alert('인증 처리 중 오류가 발생했습니다.');
//        }
//        return;
//    }

//    // 2차비밀번호 인증 모드일 경우
//    if (authGroup.classList.contains("active") && authGroup2.classList.contains("d-none")) {
//        const pwShortValue = pwShort.value.trim();
//        if (!pwShortValue) {
//            rmvSpinner();
//            alert('2차비밀번호를 입력해주세요');
//            return;
//        }
//
//        let verifyData = {
//            memberId: memberId.value.trim(),
//            pwShort: pwShortValue
//        };
//
//        try {
//            const isAdmin = window.location.pathname.includes('/admin/');
//            const endpoint = '/api/common/login/verify/bl';
//
//            const response = await fetch(endpoint, {
//                method: 'POST',
//                headers: { 'Content-Type': 'application/json' },
//                body: JSON.stringify(verifyData)
//            });
//
//            const responseData = await response.json();
//
//            if (response.ok && responseData.sysMsgCode === 'login.0000') {
//                rmvSpinner();
//                // 인증 성공 후 로그인 완료
//                const nic = isAdmin ? 'admin' : 'user';
//                window.location.href = `../${nic}/board.html`;
//            } else if (
//                response.ok && responseData.sysMsgCode === 'login.0100') {
//                rmvSpinner();
//                // 첫 로그인 시나리오
//                sessionStorage.setItem('isFirstLogin', 'true');
//                const nic = isAdmin ? 'admin' : 'user';
//                window.location.href = `../${nic}/board.html`;
//            } else {
//                rmvSpinner();
//                alert(responseData.msg || '인증 처리 중 오류가 발생했습니다.');
//            }
//        } catch (error) {
//            rmvSpinner();
//            console.error('인증 에러:', error);
//            alert('인증 처리 중 오류가 발생했습니다.');
//        }
//        return;
//    }
//    
//    // 2차비밀번호 등록 모드일 경우
//    if (authGroup.classList.contains("active") && authGroup2.classList.contains("active")) {
//        const pwShortValue = pwShort.value.trim();
//        const pwShortChkValue = pwShortChk.value.trim();
//        if (!pwShortValue) {
//            rmvSpinner();
//            alert('2차비밀번호를 입력해주세요');
//            return;
//        } else if (!/^\d{6}$/.test(pwShortValue)) {
//			rmvSpinner();
//            alert('2차비밀번호는 6자리 숫자로 입력 해 주세요');
//            return;
//		}
//        
//        if (!pwShortChkValue) {
//			rmvSpinner();
//            alert('2차비밀번호 확인을 입력해주세요');
//            return;
//		}
//		
//		if (pwShortValue != pwShortChkValue) {
//			rmvSpinner();
//            alert('2차비밀번호가 일치하지 않습니다.');
//            return;
//		}
//
//        let verifyData = {
//            memberId: memberId.value.trim(),
//            pwShort: pwShortValue
//        };
//
//        try {
//            const isAdmin = window.location.pathname.includes('/admin/');
//            const endpoint = '/api/common/login/verify/bl';
//
//            const response = await fetch(endpoint, {
//                method: 'POST',
//                headers: { 'Content-Type': 'application/json' },
//                body: JSON.stringify(verifyData)
//            });
//
//            const responseData = await response.json();
//
//            if (response.ok && responseData.sysMsgCode === 'login.0000') {
//                rmvSpinner();
//                // 인증 성공 후 로그인 완료
//                const nic = isAdmin ? 'admin' : 'user';
//                window.location.href = `../${nic}/board.html`;
//            } else if (
//                response.ok && responseData.sysMsgCode === 'login.0100') {
//                rmvSpinner();
//                // 첫 로그인 시나리오
//                sessionStorage.setItem('isFirstLogin', 'true');
//                const nic = isAdmin ? 'admin' : 'user';
//                window.location.href = `../${nic}/board.html`;
//            } else {
//                rmvSpinner();
//                alert(responseData.msg || '인증 처리 중 오류가 발생했습니다.');
//            }
//        } catch (error) {
//            rmvSpinner();
//            console.error('인증 에러:', error);
//            alert('인증 처리 중 오류가 발생했습니다.');
//        }
//        return;
//    }
    
    // sms 인증 모드일 경우
    if (authGroup.classList.contains("active")) {
    	const sendVerifValue = sendVerif.value.trim();
    	
        if (!sendVerifValue) {
            rmvSpinner();
            alert('인증번호를 입력 해 주세요.');
            return;
        }

        let verifyData = {
            memberId: memberId.value.trim(),
            verificationCode: sendVerifValue
        };

        try {
            const isAdmin = window.location.pathname.includes('/admin/');
            const endpoint = '/api/common/login/verify/bl';

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(verifyData)
            });

            const responseData = await response.json();

            if (response.ok && responseData.sysMsgCode === 'login.0000') {
                rmvSpinner();
                // 인증 성공 후 로그인 완료
                const nic = isAdmin ? 'admin' : 'user';
                window.location.href = `../${nic}/board.html`;
            } else if (
                response.ok && responseData.sysMsgCode === 'login.0100') {
                rmvSpinner();
                // 첫 로그인 시나리오
                sessionStorage.setItem('isFirstLogin', 'true');
                const nic = isAdmin ? 'admin' : 'user';
                window.location.href = `../${nic}/board.html`;
            } else {
                rmvSpinner();
                alert(responseData.msg || '인증 처리 중 오류가 발생했습니다.');
            }
        } catch (error) {
            rmvSpinner();
            console.error('인증 에러:', error);
            alert('인증 처리 중 오류가 발생했습니다.');
        }
        return;
    }
    
    // 일반 로그인 시도
    try {
        const isAdmin = window.location.pathname.includes('/admin/');
        const endpoint = isAdmin ? '/api/admin/login/login/bl'
            : '/api/user/login/login/bl';

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(loginData)
        });

        const responseData = await response.json();
        rmvSpinner();

        // 이메일 인증 필요 상황 먼저 체크
//        if (response.status === 202 && responseData.sysMsgCode
//            === 'login.0010') {
//            // 이메일 인증 필요
//            // 인증칸 표시
//            authGroup.classList.remove("d-none");
//            authGroup.classList.add("active");
//            pwShort.focus();
//            loginBtn.textContent = "이메일 인증";
//
//            // ID/PW 필드 비활성화
//            memberId.disabled = true;
//            emplyPass.disabled = true;

        if (response.status === 202 && responseData.sysMsgCode === 'login.0014') {
            // sms 인증 필요
            // 인증칸 표시
            authGroup.classList.remove("d-none");
            authGroup.classList.add("active");
            sendVerif.focus();
            loginBtn.textContent = "인증번호 입력";

            // ID/PW 필드 비활성화
            memberId.disabled = true;
            emplyPass.disabled = true;
        } else if (responseData.sysMsgCode === 'login.0101') {
			alert(responseData.msg);
        } else if (response.ok) {
            // 200 OK
            if (responseData.sysMsgCode === 'login.0000') {
                // 로그인 성공
                const nic = isAdmin ? 'admin' : 'user';
                window.location.href = `../${nic}/board.html`;
            } else {
                alert(`로그인 성공, 하지만 알 수 없는 코드: ${responseData.sysMsgCode}`);
            }
        } else if (response.status === 402) {
			window.location.href = responseData.redirect;
        } else if (response.status === 409) {
            // 세션 충돌 감지 (CONFLICT 상태)
            if (responseData.conflictId) {
                // 대기 화면 표시
                if (window.loginWaitingManager) {
                    window.loginWaitingManager.showWaitingScreen(responseData.conflictId);
                } else {
                    // loginWaiting.js가 로드되지 않은 경우 fallback
                    alert(responseData.msg || '다른 위치에서 접속 중입니다. 잠시 후 다시 시도해주세요.');
                }
            } else {
                alert(responseData.msg || '세션 충돌이 감지되었습니다.');
            }
		} else {
            // 로그인 실패 처리
            alert(responseData.msg || '로그인 처리 중 오류가 발생했습니다.');
            location.reload();
        }
    } catch (error) {
        rmvSpinner();
        alert('로그인 처리 중 오류가 발생했습니다.');
        location.reload();
    }
}

// 이벤트 리스너 설정
document.addEventListener('DOMContentLoaded', function() {
    // 폼 필드 초기화
    memberId.value = '';
    emplyPass.value = '';
    sendVerif.value = '';

    // 버튼 상태 초기화
    loginBtn.classList.add("disabled");

    // 이메일 인증 그룹 초기화(처음에는 숨김 상태)
    authGroup.classList.add("d-none");
    authGroup.classList.remove("active");

    // 클릭 이벤트 설정
    loginBtn.addEventListener('click', debouncedHandleLogin);
});

// Enter 키 이벤트 처리
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleLogin();
    }
});

document.addEventListener('DOMContentLoaded', function () {
    logOut('B');
});
