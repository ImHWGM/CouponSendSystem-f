let loginUserAuth;     // 로그인 사용자 권한(A,B,C,D)
let loginUserCompSeq;  // 로그인 사용자의 companySeq (C,D면 이것만 사용)
let fileSize, fileType, fileName;

$(document).ready(function () {
    // 1) 팝업 페이지 진입 시, 서버에서 로그인 사용자의 권한 & 회사 목록 가져오기
    initPopupPage();

    // 2) 파일 선택 시 라벨 표시
    $("#accFile").on("change", function (e) {
        const fileObj = e.target.files[0];
        const $fileInfo = $("#fileInfo");

        if (fileObj) {
            fileSize = fileObj.size;
            fileType = fileObj.type;
            fileName = fileObj.name;
            $fileInfo.text(fileName);
        } else {
            $fileInfo.text("파일이 선택되지 않았습니다.");
            fileSize = null;
            fileType = null;
            fileName = null;
        }
    });
});

function initPopupPage() {
    console.log("[initPopupPage] GET /api/admin/member/init");
    $.ajax({
        url: "/api/admin/member/init",
        type: "GET",
        dataType: "json",
        success: function (data) {
            console.log("[initPopupPage] success:", data);
            if (data.resultCode === "0000") {
                const companyList = data.companyList || [];
                loginUserAuth = data.currentUserAuth;
                loginUserCompSeq = data.currentUserCompSeq;

                // 1) 권한이 A/B -> 회사 드롭다운 채우고 보이기
                if (loginUserAuth === "A" || loginUserAuth === "B") {
                    renderCompanySelect(companyList);
                    $("#selectCompanyWrapper").show();

                    // 2) 권한이 C/D -> 숨기고, loginUserCompSeq만 사용
                } else {
                    $("#selectCompanyWrapper").hide();
                }
            } else {
                alert("초기 데이터 로딩 실패:\n" + data.resultMsg);
                window.close();
            }
        },
        error: function (xhr, status, error) {
            console.error("[initPopupPage] AJAX error:", error);
            alert("서버와의 통신 중 오류가 발생했습니다.");
            window.close();
        }
    });
}

// 회사 드롭다운 채우기
function renderCompanySelect(companyList) {
    const $select = $("#clientGroup");
    $select.empty();
    $select.append('<option value="">고객사 선택</option>');

    if (!companyList || companyList.length === 0) {
        return;
    }

    companyList.forEach(co => {
        const optionHtml = `<option value="${co.seq}">${co.companyName}</option>`;
        $select.append(optionHtml);
    });
}

// "양식 다운" 버튼
function downloadExcelTemplate() {
     window.location.href = '/api/admin/member/excel/template';
}

// "파일 등록" 버튼
function submitFile() {
    // 1) 파일 유효성
    if (!fileSize) {
        alert('업로드할 엑셀 파일을 선택해주세요.');
        return;
    }
    
    // 파일 형식 검증
    if (!fileName.endsWith('.xls') && !fileName.endsWith('.xlsx')) {
        alert('엑셀 파일(.xls 또는 .xlsx)만 업로드 가능합니다.');
        return;
    }
    
    // 파일 크기 검증 (10MB 제한)
    if (fileSize > 10 * 1024 * 1024) {
        alert('파일 크기는 10MB 이하여야 합니다.');
        return;
    }

    // 2) companySeq 결정
    let companySeqToUse = null;
    if (loginUserAuth === "A" || loginUserAuth === "B") {
        // 최고관리자 -> #clientGroup에서 선택
        const selectedVal = $("#clientGroup").val();
        if (!selectedVal) {
            alert("고객사를 선택해주세요.");
            return;
        }
        companySeqToUse = selectedVal;
    } else {
        // C, D -> 세션(백엔드 init API 응답)에서 받은 companySeq
        companySeqToUse = loginUserCompSeq;
    }

    if (!confirm("등록하시겠습니까?")) {
        return;
    }

    const formData = new FormData();
    const fileObj = $("#accFile")[0].files[0];
    formData.append('file', fileObj);

    const memberDto = {
        companySeq: companySeqToUse
    };
    formData.append(
        'memberDto',
        new Blob([JSON.stringify(memberDto)], {type: 'application/json'})
    );

    fetch('/api/admin/member/excel/upload', {
        method: 'POST',
        body: formData
    })
    .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            console.log('Upload failed with status:', res.status);
            console.log('Response data:', data);
            
            // validation 실패 시 구체적인 에러 메시지 표시
            const msg = data.resultMsg || data.msg || '업로드 실패하였습니다.';
            throw new Error(msg);
        }
        return data;
    })
    .then(data => {
        console.log('[submitFile] success:', data);
        alert('일괄등록이 완료되었습니다.');
        window.close();
    })
    .catch(err => {
        console.log('error:', err);
        if (err.message.includes('중복된 사원번호') || err.message.includes('다음 계정들은')) {
            alert('다음 계정들은 등록되지 않았습니다:\n\n' + err.message);
        } else if (err.message.includes('파일') || err.message.includes('엑셀') || err.message.includes('고객사')) {
            // validation 에러 메시지 처리
            alert('입력값 확인 필요:\n' + err.message);
        } else {
            alert('일괄등록 실패:\n' + err.message);
        }
    });
}