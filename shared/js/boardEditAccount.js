let allowedAuthStatusesGlobal = [];
let currentAuthStatusGlobal = '';

document.addEventListener('DOMContentLoaded', function () {
    // URL에서 i 추출
    const urlParams = new URLSearchParams(window.location.search);
    const i = urlParams.get('i');

    if (!i) {
        displayMessage('잘못된 접근입니다. 계정 ID가 없습니다.', 'danger');
        window.location.href = './account.html';
        return;
    }

    // 계정 상세 정보 조회
    fetchAccountDetail(i);

    // 저장 버튼 이벤트 리스너 추가
    document.querySelector('#saveBtn').addEventListener('click', function () {
        handleSave(i);
    });

    // 계정 삭제 버튼 이벤트 리스너 추가
    document.querySelector('#deleteAccountBtn').addEventListener('click', function () {
        handleDeleteAccount(i);
    });
});

/**
 * 메시지를 표시하는 함수
 * @param {string} message - 표시할 메시지
 * @param {string} type - 메시지 유형 ('success', 'danger', 'warning', etc.)
 */
function displayMessage(message, type = 'success') {
    const messageContainer = document.getElementById('messageContainer');
    messageContainer.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="close" data-dismiss="alert" aria-label="Close">
                <span aria-hidden="true">&times;</span>
            </button>
        </div>
    `;
}

function fetchAccountDetail(i) {
    fetch(`/api/admin/editAccountBoard/edit/${i}`)
    .then(res => res.json().then(data => ({status: res.status, body: data})))
    .then(({status, body}) => {
        if (body.validFlag) {
            const {accountData, allowedAuthStatuses, msg} = body;

            console.log(accountData);

            // 글로벌 변수에 allowedAuthStatuses 저장
            allowedAuthStatusesGlobal = allowedAuthStatuses;
            currentAuthStatusGlobal = accountData.authStatus;

            // 폼 필드에 계정 데이터 설정
            document.querySelector('#accName').value = accountData.memberName;
            document.querySelector('#accId').value = accountData.memberId;
            document.querySelector(
                '#staffNumber').value = accountData.staffId;
            document.querySelector('#accPhone').value = accountData.phone;

            // 권한 선택 드롭다운 설정
            const authSelect =

                document.querySelector('#accPermissions');
            authSelect.innerHTML = '';

            allowedAuthStatusesGlobal.forEach(status => {
                const option = document.createElement('option');
                option.value = status;
                option.textContent = mapAuthStatusToName(status);

                if (status === currentAuthStatusGlobal) {
                    option.selected = true;
                }

                authSelect.appendChild(option);
            });

            // 메시지 표시 (예: 성공 메시지)
            if (msg && msg !== 'OK') {
                displayMessage(msg, 'info');
            }

            // 만약 현재 권한이 allowedAuthStatuses에 포함되지 않은 경우, 별도의 경고 메시지 표시
            if (!allowedAuthStatusesGlobal.includes(currentAuthStatusGlobal)) {
                displayMessage(`현재 계정의 권한은 "${mapAuthStatusToName(
                        currentAuthStatusGlobal)}" 입니다. 이 계정은 변경할 수 없습니다.`,
                    'warning');
                // 비활성화 필드 설정 (예: 권한 변경 불가)
                authSelect.disabled = true;
                document.querySelector('#accName').disabled = true;
                document.querySelector('#newPassword').disabled = true;
                document.querySelector('#confirmNewPassword').disabled = true;
                document.querySelector('#saveBtn').disabled = true;
                // 삭제 버튼도 숨김
                document.querySelector('#deleteAccountBtn').style.display = 'none';
            }

        } else {
            // 유효하지 않은 응답
            displayMessage(body.msg || '계정 정보를 불러오는 중 오류가 발생했습니다.', 'danger');
            window.location.href = './account.html';
        }
    })
    .catch(error => {
        console.error('계정 상세 정보 조회 에러:', error);
        displayMessage('계정 정보를 불러오는 중 오류가 발생했습니다.', 'danger');
        window.location.href = './account.html';
    });
}

const AUTH_STATUS_MAP = {
    'A': '디버거',
    'B': '최고관리자',
    'C': '전체관리자',
    'D': 'SV',
    'E': '조사원'
};

function mapAuthStatusToName(status) {
    return AUTH_STATUS_MAP[status] || '권한 없음';
}

function handleSave(i) {
    const accPermissions = document.querySelector('#accPermissions').value;
    const staffNumber = document.querySelector('#staffNumber').value;
    const accName = document.querySelector('#accName').value.trim();
    const newPassword = document.querySelector('#newPassword').value;
    const confirmNewPassword = document.querySelector(
        '#confirmNewPassword').value;
    const phone = document.querySelector('#accPhone').value.replaceAll('-', '');

    // 입력 유효성 검사
    if (!accPermissions) {
        displayMessage('계정 권한을 선택해주세요.', 'danger');
        return;
    }

    // 선택된 권한이 allowedAuthStatuses에 포함되어 있는지 확인
    if (accPermissions !== currentAuthStatusGlobal
        && !allowedAuthStatusesGlobal.includes(accPermissions)) {
        displayMessage('잘못된 권한이 선택되었습니다.', 'danger');
        return;
    }
    
    if (!staffNumber) {
		displayMessage('사원번호를 입력해주세요.', 'danger');
        return;
	}

    if (!accName) {
        displayMessage('사원명을 입력해주세요.', 'danger');
        return;
    }

    if (newPassword || confirmNewPassword) { // 비밀번호 변경 시
        if (newPassword !== confirmNewPassword) {
            displayMessage('비밀번호가 일치하지 않습니다.', 'danger');
            return;
        }
        if (newPassword.length < 8 || !/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(
                newPassword)) {
            displayMessage('비밀번호는 8자 이상, 영문과 숫자를 포함해야 합니다.', 'danger');
            return;
        }
    }

    // 수정할 데이터 준비
    const updateData = {
        memberId: document.querySelector('#accId').value,
        authStatus: accPermissions,
        staffId: staffNumber,
        memberName: accName,
        phone: phone,
        newPassword: newPassword ? newPassword : null,
        confirmNewPassword: confirmNewPassword ? confirmNewPassword : null // 추가된 부분
    };

    // 변경 사항 확인
    if (confirm('계정 정보를 수정하시겠습니까?')) {
        // 수정 요청 보내기
        fetch(`/api/admin/editAccountBoard/edit`, {
            method: 'PUT', // 수정이므로 PUT 메소드 사용
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(updateData)
        })
        .then(
            res => res.json().then(data => ({status: res.status, body: data})))
        .then(({status, body}) => {
            if (body.validFlag) {
                alert("계정 정보가 성공적으로 수정되었습니다.");
                window.location.href = './account.html'; // 계정 목록 페이지로 이동
            } else {
                // 에러 메시지 표시
                displayMessage(body.msg || '계정 수정 중 오류가 발생했습니다.', 'danger');
            }
        })
        .catch(error => {
            console.error('계정 수정 에러:', error);
            displayMessage('계정 수정 중 오류가 발생했습니다.', 'danger');
        });
    }
}

function handleDeleteAccount(memberSeq) {
    // 모달 표시
    $('#deleteConfirmModal').modal('show');
    
    // 확인 버튼 클릭 이벤트 (기존 이벤트 리스너 제거 후 새로 추가)
    document.querySelector('#confirmDeleteBtn').onclick = function() {
        // 삭제 요청 보내기
        fetch(`/api/admin/editAccountBoard/delete/${memberSeq}`, {
            method: 'DELETE'
        })
        .then(res => res.json().then(data => ({status: res.status, body: data})))
        .then(({status, body}) => {
            $('#deleteConfirmModal').modal('hide');
            
            if (body.validFlag) {
                alert("계정이 성공적으로 삭제되었습니다.");
                window.location.href = './account.html'; // 계정 목록 페이지로 이동
            } else {
                // 에러 메시지 표시
                displayMessage(body.msg || '계정 삭제 중 오류가 발생했습니다.', 'danger');
            }
        })
        .catch(error => {
            $('#deleteConfirmModal').modal('hide');
            console.error('계정 삭제 에러:', error);
            displayMessage('계정 삭제 중 오류가 발생했습니다.', 'danger');
        });
    };
}