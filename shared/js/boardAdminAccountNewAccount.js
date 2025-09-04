$(document).ready(function () {
    console.log("[initNewAccountPage] Document ready");
    initNewAccountPage();

    // 저장 버튼 클릭 시
    $(".btn-primary").on("click", function () {
        saveNewAccount();
    });
});

function initNewAccountPage() {
    console.log("[initNewAccountPage] Sending AJAX GET request to /api/admin/member/init");

    fetch("/api/admin/member/init", {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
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
            console.log("[initNewAccountPage] Success:", data);

            if (data.resultCode === "0000") {
                // 1) 회사 목록 렌더링
                renderCompanyList(data.companyList);
                // 2) 권한 목록 렌더링
                renderAuthList(data.allowedAuthList);
            } else {
                alert("오류가 발생했습니다.\n" + data.resultMsg);
            }
        })
        .catch((error) => {
            console.log("[initNewAccountPage] Fetch error:", error);
            alert("서버와의 통신 중 오류가 발생했습니다.");
        });
}

// 회사 목록 렌더링
function renderCompanyList(companyList) {
    console.log("[renderCompanyList] Rendering company list:", companyList);
    var $clientGroup = $("#clientGroup");
    $clientGroup.empty();

    if (!companyList || companyList.length === 0) {
        $clientGroup.append('<option value="">회사 없음</option>');
        $clientGroup.prop("disabled", true);
        return;
    }

    // 회사가 여러개일 때만 드롭다운 활성화
    if (companyList.length > 1) {
        $clientGroup.prop("disabled", false);
    } else {
        $clientGroup.prop("disabled", true);
    }

    for (var i = 0; i < companyList.length; i++) {
        var co = companyList[i];
        // 실제로 API로 보낼 때 필요한 companySeq를 value에 세팅
        $clientGroup.append(
            '<option value="' + co.seq + '">' + co.companyName + '</option>'
        );
    }
}

// 권한 목록 렌더링
function renderAuthList(authList) {
    console.log("[renderAuthList] Rendering auth list:", authList);
    var $accPermissions = $("#accPermissions");
    $accPermissions.empty();

    // 1) 권한 목록이 없으면
    if (!authList || authList.length === 0) {
        $accPermissions.append('<option value="">권한 없음</option>');
        $accPermissions.prop("disabled", true);
        return;
    }

    // 2) “조사원” 하나만 있으면 드롭다운 숨기기
    if (authList.length === 1 && authList[0] === "조사원") {
        $(".form-group.row:has(#accPermissions)").hide();
        return;
    }

    // 나머지 경우: 일반적으로 드롭다운 표시
    $(".form-group.row:has(#accPermissions)").show();
    $accPermissions.prop("disabled", false);
    $accPermissions.append('<option label="선택"></option>');
    for (var i = 0; i < authList.length; i++) {
        var auth = authList[i];
        $accPermissions.append(
            '<option value="' + auth + '">' + auth + '</option>'
        );
    }
}

function saveNewAccount() {
    // 1) 화면 입력값 가져오기
    var companySeq = $("#clientGroup").val(); // 회사명 드롭다운
    var staffId = $("#accCode").val().trim(); // 사원코드
    var name = $("#accName").val().trim(); // 사원명
//    var email = $("#accEmail").val().trim(); // 이메일
    var phone = $("#phone").val().trim(); // 전화번호
    var pw = $("#password").val().trim(); // 비밀번호

    var $accPermissions = $("#accPermissions");
    var authLabel;
    if ($accPermissions.parent().css("display") === "none") {
        authLabel = "조사원";
    } else {
        authLabel = $accPermissions.val();
    }

    // 2) authLabel(문자열) → 실제 DB 저장 시 쓸 코드(B, C, D, E) 매핑
    var authCode = convertAuthLabelToCode(authLabel);

    var requestData = {
        companySeq: companySeq,
        staffId: staffId,
        name: name,
//        email: email,
        phone: phone,
        pw: pw, // 빈 값일 경우 백엔드에서 기본 비밀번호 설정
        authStatus: authCode,
    };

    console.log("[saveNewAccount] requestData:", requestData);

    // 필수 입력값 확인
    if (!companySeq) {
        alert("회사명을 선택하세요.");
        return;
    }
    if (!staffId) {
        alert("사원코드를 입력하세요.");
        return;
    }
    if (staffId.length > 50) {
        alert("사원코드는 50자 이하로 입력해주세요.");
        return;
    }
    if (!name) {
        alert("사원명을 입력하세요.");
        return;
    }
    if (name.length > 50) {
        alert("사원명은 50자 이하로 입력해주세요.");
        return;
    }
//    if (!email) {
//        alert("이메일을 입력하세요.");
//        return;
//    }
    if (!phone) {
        alert("전화번호를 입력하세요.");
        return;
    }
    
    // 전화번호 형식 검증
    const phoneNumbers = phone.replace(/[^0-9]/g, '');
    if (phoneNumbers.length < 10 || phoneNumbers.length > 11) {
        alert("전화번호는 10-11자리 숫자로 입력해주세요.");
        return;
    }
    
    if (!authCode) {
        alert("권한을 선택하세요.");
        return;
    }

    // Fetch API로 POST 요청
    fetch("/api/admin/member/create", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
    })
	    .then((response) => {
	        if (!response.ok) {
	            return response.json().then((data) => {
	                // validation 실패 시 구체적인 에러 메시지 표시
	                const errorMessage = data.msg || 'Unknown error';
	                throw new Error(errorMessage);
	            });
	        }
	        return response.json();
	    })
	    .then((data) => {
        	alert(data.msg || "계정이 성공적으로 등록되었습니다.");
        	window.location.href = "/admin/account.html";
        })
	    .catch((error) => {
            console.error('Error:', error);
            alert("계정 등록 실패:\n" + error.message);
        });
}

// “최고 관리자” “기업관리자” “PM” “조사원” → B, C, D, E 매핑
function convertAuthLabelToCode(label) {
    switch (label) {
        case "최고관리자":
            return "B";
        case "전체관리자":
            return "C";
        case "SV":
            return "D";
        case "조사원":
            return "E";
        default:
            return "";
    }
}