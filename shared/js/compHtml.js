// 2025-07-29 추가
var head = document.head;
var title = head.querySelector("title");

if (title) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "../css/ionicons.min.css";

    if (title.nextSibling) {
        head.insertBefore(link, title.nextSibling);
    } else {
        head.appendChild(link);
    }
}

if(document.querySelector('#brHeader')){
	fetch('/api/logininfo/admin', {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        }
    })
    .then((response) => {
        if (!response.ok) {
            return response.json().then((data) => {
            	switch (data.sysMsgCode) {
               		default :
               			throw new Error(data.msg || 'Unknown error');
            	}
            });
        }
        return response.json();
    })
    .then((data) => {
        let headerHtmls = `
            <div class="namebox-wrap">
                <h5>
                    <span>${data.authStatus}</span>
                    <span class="admin-name">${data.name}</span>
                    <span>님</span>
                </h5>
            </div>
		    <div class="br-header-right">
		        <a href="javascript:void(0)" class="navicon-right" onclick="logOut()">
		            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-log-out align-middle"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
		            <span>로그아웃</span>
		        </a>
		    </div>
		`;
        console.log("data: ",data);
		document.querySelector('#brHeader').insertAdjacentHTML('afterbegin', headerHtmls);
    })
    .catch((error) => {
        alert(error.message);
    });
}
    
	

let sideHtmls = `
<label class="sidebar-label tx-09r">메뉴</label>
<ul class="br-sideleft-menu">
    <li class="br-menu-item">
        <a href="" class="br-menu-link show-sub active" style="background-color: #262a2f; background-image: none;">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
            <span class="menu-item-label">발송관리</span>
        </a>
        <ul class="br-menu-sub py-2 px-5">
            <li class="sub-item mb-1"><a href="./board.html" class="sub-link">조사관리</a></li>
            <li class="sub-item"><a href="./view-all.html" class="sub-link">발송조회</a></li>
        </ul>
    </li>
    <li class="br-menu-item">
        <a href="./goods.html" class="br-menu-link">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
            <span class="menu-item-label">상품관리</span>
        </a>
    </li>
    <li class="br-menu-item">
        <a href="./account.html" class="br-menu-link">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            <span class="menu-item-label">계정관리</span>
        </a>
    </li>
</ul>
`;
document.querySelector('#brSideleft').insertAdjacentHTML('afterbegin', sideHtmls);

let pageName = window.location.pathname.split('/').slice(-1)[0];
let activeApplyLists = document.querySelectorAll('.br-menu-link');
const subItems = document.querySelectorAll('.br-menu-sub li.sub-item a.sub-link'); // 2025-07-30 추가
switch(true){
    case pageName === 'board.html':
    case pageName === 'prj_detail.html':
    case pageName === 'new_prj.html':
    case pageName === 'prj_edit.html':
    case pageName.startsWith('user_detail'):
        activeApplyLists[0].classList.add('active');
        document.querySelector('.show-sub').style.backgroundColor = '#0866C6'; // 2025-07-30 추가
        subItems[0].classList.add('active'); // 2025-07-30 추가
        break;

    // 2025-07-30 추가~
    case pageName === 'view-all.html':
        activeApplyLists[0].classList.add('active');
        document.querySelector('.show-sub').style.backgroundColor = '#0866C6';
        subItems[1].classList.add('active');
        break;
    // ~2025-07-30 추가

    case pageName === 'goods.html':
    case pageName === 'new_goods.html':
        activeApplyLists[1].classList.add('active');
        break;
    case pageName === 'account.html':
    case pageName === 'new_account.html':
    case pageName.startsWith('edit_acc'):
        activeApplyLists[2].classList.add('active');
        break;
}

if(document.querySelector('footer.br-footer')){
    let subFooter = `
    <div class="footer-left">
        <div class="mg-b-2">본 시스템은 (주)모바일이앤엠애드의 소유이며, 한국갤럽조사원연구원 외 외부 노출 및 사용이 금지되며, 자료 유출시 법적책임을 물을수 있습니다.</div>
        <div class="mg-b-2">사업자번호: 215-87-19169 | 사업자주소: 서울시 송파구 법원로9길 26 H비즈니스파크 C동 1303호 | 사업자명: 추민기 | 대표자명: 추민기 | 연락처: 1644-3614</div>
        <div>Copyright © 2024. Mobile E&MAd. All Rights Reserved.</div>
    </div>
    <div class="footer-right d-flex align-items-center justify-content-end">
        <img src="https://www.gallup.co.kr/images/logo.png" alt="">
    </div>
    `;
    document.querySelector('footer.br-footer').insertAdjacentHTML('afterbegin', subFooter);
}