// 비밀번호 재설정 요청을 처리하는 함수 (사용자 및 관리자 공용)
function passResetReq() {
    $('#modaldemo4').modal('show');
}

// 비밀번호 재설정 요청을 서버로 전송하는 함수 (사용자 및 관리자 공용)
function sendPasswordResetRequest() {
    const memberId = $('#resetMemberId').val() ? $(
        '#resetMemberId').val().trim() : '';
    const email = $('#resetEmail').val() ? $('#resetEmail').val().trim() : '';

    // 입력 유효성 검증
    if (memberId === "" || email === "") {
        alert('아이디와 이메일 주소를 모두 입력해주세요.');
        return;
    }

    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('유효한 이메일 주소를 입력해주세요.');
        return;
    }

    // 백엔드에 비밀번호 재설정 요청 전송
    spinner();
    
    fetch('/api/common/changePassword/lost/bl', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            memberId: memberId,
            email: email
        })
    })
    .then(response => response.json())
    .then(data => {
        $('#modaldemo4').modal('hide');
        switch (data.sysMsgCode) {
            case "0000":
				rmvSpinner();
                $('#modaldemo5').modal('show');
                break;
            default:
                alert(data.msg || "알 수 없는 오류가 발생했습니다.");
                rmvSpinner();
        }

    })
    .catch(error => {
        console.error("Error:", error);
        alert("서버와의 통신 중 오류가 발생했습니다.");
    });
}

// 비밀번호 재설정을 처리하는 함수 (reset-password.html 공용)
function resetPassword() {
    const token = getTokenFromURL();
    const newPassword = $('#newPassword').val() ? $('#newPassword').val().trim()
        : '';
    const confirmNewPassword = $('#confirmNewPassword').val() ? $(
        '#confirmNewPassword').val().trim() : '';

    // 입력 유효성 검증
    if (!token) {
        alert('유효한 토큰이 없습니다.');
        return;
    }

    if (newPassword === "" || confirmNewPassword === "") {
        alert('비밀번호와 비밀번호 확인을 모두 입력해주세요.');
        return;
    }

    // 비밀번호 규칙 검증
    const conditions = [
        {check: () => newPassword.trim() !== '', message: '비밀번호를 입력해주세요.'},
        {
            check: () => /[a-zA-Z]/.test(newPassword),
            message: '비밀번호에는 적어도 하나의 영문 대소문자가 포함되어야 합니다.'
        },
        {
            check: () => /[^a-zA-Z0-9]/.test(newPassword),
            message: '비밀번호에는 적어도 하나의 특수문자가 포함되어야 합니다.'
        },
        {
            check: () => newPassword.length >= 10,
            message: '비밀번호는 10자 이상이어야 합니다.'
        },
        {
            check: () => newPassword === confirmNewPassword,
            message: '비밀번호가 일치하지 않습니다.'
        }
    ];

    for (const condition of conditions) {
        if (!condition.check()) {
            failModal('modaldemo7', '확인 요함', condition.message);
            $('#newPassword').val('');
            $('#confirmNewPassword').val('');
            return;
        }
    }

    // 백엔드에 비밀번호 재설정 요청 전송
    fetch('/api/common/changePassword/reset/bl', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            resetToken: token,
            newPassword: newPassword,
            confirmNewPassword: confirmNewPassword
        })
    })
    .then(response => response.json())
    .then(data => {
        switch (data.sysMsgCode) {
            case "0000":
                sucModal(
                    'modaldemo6',
                    '변경 완료',
                    ['비밀번호가 정상적으로 변경되었습니다.', '이제 변경한 비밀번호로 접속 하실 수 있습니다.']
                );
                $('#newPassword').val('');
                $('#confirmNewPassword').val('');
                break;
            default:
                failModal('modaldemo7', '오류 발생', data.msg);
        }

    })
    .catch(error => {
        failModal('modaldemo7', '오류 발생', "서버와의 통신 중 오류가 발생했습니다.");
    });
}

// URL에서 토큰을 가져오는 함수
function getTokenFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('token');
}

// 성공 모달을 여는 함수
function sucModal(modalId, title, messages) {
    const modal = $('#' + modalId);
    modal.find('h4').text(title);
    
    const messageContainer = modal.find('.modal-body p');
    messageContainer.remove(); 
    
    const newMessageContainer = $('<p class="mg-b-20 mg-x-20"></p>');
    messages.forEach(msg => {
        newMessageContainer.append(`${msg}<br>`);
    });

    modal.find('.modal-body').append(newMessageContainer);
    modal.modal('show');
}

// 실패 모달을 여는 함수
function failModal(modalId, title, message) {
    const modal = $('#' + modalId);
    modal.find('h4').text(title);
    const messageContainer = modal.find('p');
    messageContainer.text(message);
    modal.modal('show');
}

// Enter 키를 눌렀을 때 호출되는 함수 (공용)
function handleKeyUp(evt) {
    // Enter 키 체크
    if (evt.key === 'Enter') {
        // reset-password 페이지인지 확인
        if (document.getElementById('resetForm')) {
            // reset-password.html 페이지
            resetPassword();
        } else if (document.getElementById('resetMemberId')
            && document.getElementById('resetEmail')) {
            // admin/signin.html 또는 user/signin.html의 비밀번호 재설정 모달
            sendPasswordResetRequest();
        }
    }

    // 필드 상태에 따라 버튼 상태 업데이트
    if (document.getElementById('resetForm')) {
        // reset-password.html
        checkResetPasswordFields();
    } else if (document.getElementById('resetMemberId')
        && document.getElementById('resetEmail')) {
        // admin 또는 user 페이지 비밀번호 재설정 모달
        checkRequestPasswordResetFields();
    }
}

// 비밀번호 재설정 폼의 필드를 확인하여 버튼을 활성화/비활성화 하는 함수 (reset-password.html 전용)
function checkResetPasswordFields() {
    const newPassword = $('#newPassword').val() ? $('#newPassword').val().trim()
        : '';
    const confirmNewPassword = $('#confirmNewPassword').val() ? $(
        '#confirmNewPassword').val().trim() : '';
    const passBtn = $('#passBtn');

    if (newPassword && confirmNewPassword) {
        passBtn.removeClass('disabled');
        passBtn.prop('disabled', false);
    } else {
        passBtn.addClass('disabled');
        passBtn.prop('disabled', true);
    }
}

// 비밀번호 재설정 요청 폼의 필드를 확인하여 버튼을 활성화/비활성화 하는 함수 (admin/user signin 페이지 모달 전용)
function checkRequestPasswordResetFields() {
    const memberId = $('#resetMemberId').val() ? $(
        '#resetMemberId').val().trim() : '';
    const email = $('#resetEmail').val() ? $('#resetEmail').val().trim() : '';
    const submitBtn = $('#submitBtn');

    if (submitBtn.length) { // submitBtn이 존재하는지 확인
        if (memberId && email) {
            submitBtn.removeClass('disabled');
            submitBtn.prop('disabled', false);
        } else {
            submitBtn.addClass('disabled');
            submitBtn.prop('disabled', true);
        }
    }
}

// 첫번째 로그인일 경우
function firstModal() {
    $(function(){
        var effect = $(this).attr('data-effect');
        $('#modaldemo3').addClass(effect);
        $('#modaldemo3').modal({
            backdrop: 'static',
            keyboard: false
        });
        $('#modaldemo3').modal('show');
    });
}

// 첫 로그인 시 비밀번호 유효성 검사 및 변경 함수
async function passValid() {
    const passModal = document.querySelector('#modaldemo3');
    if (!passModal) return;

    const inputs = passModal.querySelectorAll('input[type="password"]');
    if (inputs.length < 2) {
        alert('비밀번호를 모두 입력해주세요');
        return;
    }

    const [password, confirmNewPassword] = [inputs[0].value, inputs[1].value];

    const conditions = [
        {check: () => password.trim() !== '', message: '비밀번호는 공백일 수 없습니다.'},
        {
            check: () => /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password),
            message: '비밀번호는 8자 이상, 영문과 숫자를 포함해야 합니다.'
        },
        {
            check: () => password === confirmNewPassword,
            message: '비밀번호가 일치하지 않습니다.'
        }
    ];

    for (const condition of conditions) {
        if (!condition.check()) {
            alert(condition.message);
            return;
        }
    }

    // 비밀번호 변경 요청을 서버로 전송
    const newPassword = password;

    fetch('/api/common/changePassword/first/time', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            newPassword: newPassword,
            confirmNewPassword: confirmNewPassword
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(errorData => {
                alert(errorData.msg || '알 수 없는 오류가 발생했습니다.');
                throw new Error(errorData.msg || '알 수 없는 오류가 발생했습니다.');
            });
        }
        return response.json();
    })
    .then(data => {
        switch (data.sysMsgCode) {
            case "0000":
                sucModal(
                    'modaldemo6',
                    '변경 완료',
                    [
                        '비밀번호가 정상적으로 변경되었습니다.',
                        '이제 변경하신 비밀번호로 접속 하실 수 있습니다.'
                    ]
                );
                $('#newPassword').val('');
                $('#confirmNewPassword').val('');
                sessionStorage.removeItem('isFirstLogin');
                $('#modaldemo3').modal('hide');

                const isAdmin = window.location.pathname.includes('/admin/');
                const nic = isAdmin ? 'admin' : 'user';
                window.location.href = `../${nic}/board.html`;
                break;

            case "change.0001":
                failModal('modaldemo7', '오류 발생', '유효한 ID가 아닙니다.');
                break;
            case "change.0003":
                failModal('modaldemo7', '오류 발생',
                    data.msg || '변경할 비밀번호를 입력해주세요.');
                break;
            case "change.0005":
                failModal('modaldemo7', '오류 발생',
                    data.msg || '비밀번호 항목은 필수 입력값입니다.');
                break;
            case "change.0006":
                failModal('modaldemo7', '오류 발생', data.msg
                    || '비밀번호는 적어도 하나의 문자와 하나의 특수문자를 포함하고 10자 이상이어야 합니다.');
                break;
            case "change.0007":
                failModal('modaldemo7', '오류 발생',
                    data.msg || '입력하신 비밀번호가 일치하지 않습니다. 다시 확인해주세요.');
                break;
            case "change.0009":
                failModal('modaldemo7', '오류 발생',
                    data.msg || '기존 비밀번호와 동일한 비밀번호는 사용할 수 없습니다.');
                break;
            default:
                failModal('modaldemo7', '오류 발생',
                    data.msg || '비밀번호 변경에 실패했습니다.');
        }
    })
    .catch(error => {
        console.error('비밀번호 변경 오류:', error);
        failModal('modaldemo7', '오류 발생', "서버와의 통신 중 오류가 발생했습니다.");
    });
}

// 첫 로그인 시 비밀번호 변경 건너뛰기 함수
async function skipPasswordChange() {
    try {
        const response = await fetch('/api/common/changePassword/skip/first/time', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'}
        });
        
        const data = await response.json();
        
        if (response.ok && data.sysMsgCode === "0000") {
            sessionStorage.removeItem('isFirstLogin');
            $('#modaldemo3').modal('hide');
            
            const isAdmin = window.location.pathname.includes('/admin/');
            const nic = isAdmin ? 'admin' : 'user';
            window.location.href = `../${nic}/board.html`;
        } else {
            alert(data.msg || '건너뛰기 처리 중 오류가 발생했습니다.');
        }
    } catch (error) {
        console.error('건너뛰기 처리 오류:', error);
        alert('서버와의 통신 중 오류가 발생했습니다.');
    }
}