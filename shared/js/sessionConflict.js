/**
 * 세션 충돌 관리 시스템
 * WebSocket을 통한 실시간 통신 및 모달 처리
 */
class SessionConflictManager {
  constructor() {
    this.websocket = null;
    this.userId = null;
    this.conflictId = null;
    this.countdownTimer = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;

    this.init();
  }

  async init() {
    // 로그인된 사용자 정보 가져오기 (API에서)
    this.userId = await this.getCurrentUserId();

    if (this.userId) {
      this.connectWebSocket();
    }
  }

  connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/session-conflict?userId=${this.userId}`;

    this.websocket = new WebSocket(wsUrl);

    this.websocket.onopen = (event) => {
      console.log('WebSocket 연결 성공:', event);
      
      // 재연결 카운터 초기화
      this.reconnectAttempts = 0;

      // 연결 후 사용자 등록
      this.sendMessage({
        type: 'REGISTER',
        userId: this.userId
      });
    };

    this.websocket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      console.log('WebSocket 메시지 수신:', message);

      this.handleWebSocketMessage(message);
    };

    this.websocket.onclose = (event) => {
      console.log('WebSocket 연결 종료:', event);
      
      // 재연결 시도 (최대 5회)
      if (this.reconnectAttempts < this.maxReconnectAttempts && this.userId) {
        this.reconnectAttempts++;
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), 30000); // 지수적 백오프 (최대 30초)
        
        console.log(`WebSocket 재연결 시도 ${this.reconnectAttempts}/${this.maxReconnectAttempts} (${delay}ms 후)`);
        setTimeout(() => {
          this.connectWebSocket();
        }, delay);
      } else {
        console.warn('WebSocket 재연결 제한 초과 또는 사용자 정보 없음');
      }
    };

    this.websocket.onerror = (error) => {
      console.error('WebSocket 오류:', error);
    };
  }

  handleWebSocketMessage(message) {
    switch (message.type) {
      case 'SESSION_CONFLICT_DETECTED':
        this.showConflictModal(message);
        break;
      case 'CONFLICT_RESULT':
        this.handleConflictResult(message);
        break;
      case 'FORCE_LOGOUT':
        this.handleForceLogout(message);
        break;
      default:
        console.log('알 수 없는 메시지 타입:', message.type);
    }
  }

  showConflictModal(message) {
    const modal = this.createConflictModal(message);
    document.body.appendChild(modal);

    // 30초 카운트다운 시작
    this.startCountdown(30, message.conflictId);

    // 모달 표시
    $(modal).modal('show');

    // 모달 외부 클릭 및 ESC 키 비활성화
    $(modal).modal({
      backdrop: 'static',
      keyboard: false
    });

    // 모달이 강제로 닫힌 경우 처리 (사용자가 선택하지 않고 닫은 경우)
    let userMadeChoice = false;
    
    // 사용자가 승인/차단 버튼을 눌렀을 때 플래그 설정
    window.sessionConflictUserChoice = false;
    
    $(modal).on('hidden.bs.modal', () => {
      if (!window.sessionConflictUserChoice) {
        // 사용자가 선택하지 않고 모달을 닫은 경우 -> 차단으로 처리
        console.log('모달이 선택 없이 닫힘 - 차단으로 처리');
        this.rejectLogin(message.conflictId);
      }
      window.sessionConflictUserChoice = false;
    });
  }

  createConflictModal(message) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.id = 'sessionConflictModal';
    modal.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header bg-warning">
                        <h5 class="modal-title">
                            <i class="fas fa-exclamation-triangle"></i>
                            세션 충돌 감지
                        </h5>
                    </div>
                    <div class="modal-body text-center">
                        <div class="mb-3">
                            <i class="fas fa-user-shield fa-3x text-warning mb-3"></i>
                            <h6>${message.message}</h6>
                            <p class="text-muted">다른 위치에서 같은 계정으로 로그인 시도가 감지되었습니다.</p>
                        </div>
                        
                        <div class="alert alert-info">
                            <div class="d-flex justify-content-between align-items-center">
                                <span>남은 시간:</span>
                                <strong id="countdown-timer" class="text-danger">30초</strong>
                            </div>
                            <div class="progress mt-2">
                                <div id="countdown-progress" class="progress-bar progress-bar-striped progress-bar-animated bg-warning" 
                                     style="width: 100%"></div>
                            </div>
                        </div>
                        
                        <p class="small text-muted">
                            아무 선택을 하지 않으면 30초 후 새로운 로그인이 자동으로 허용되며, 
                            현재 세션이 종료됩니다.
                        </p>
                    </div>
                    <div class="modal-footer justify-content-center">
                        <button type="button" class="btn btn-success btn-lg me-3" 
                                onclick="sessionConflictManager.approveLogin('${message.conflictId}')">
                            <i class="fas fa-check"></i> 로그인 허용
                        </button>
                        <button type="button" class="btn btn-danger btn-lg" 
                                onclick="sessionConflictManager.rejectLogin('${message.conflictId}')">
                            <i class="fas fa-times"></i> 로그인 차단
                        </button>
                    </div>
                </div>
            </div>
        `;

    return modal;
  }

  startCountdown(seconds, conflictId) {
    let remaining = seconds;
    const timerElement = document.getElementById('countdown-timer');
    const progressElement = document.getElementById('countdown-progress');

    this.countdownTimer = setInterval(() => {
      remaining--;
      timerElement.textContent = `${remaining}초`;

      // 진행바 업데이트
      const progress = (remaining / seconds) * 100;
      progressElement.style.width = `${progress}%`;

      // 색상 변경 (10초 이하일 때 빨간색)
      if (remaining <= 10) {
        progressElement.className = 'progress-bar progress-bar-striped progress-bar-animated bg-danger';
        timerElement.className = 'text-danger fw-bold';
      }

      if (remaining <= 0) {
        clearInterval(this.countdownTimer);
        window.sessionConflictUserChoice = true; // 타임아웃도 선택된 것으로 처리
        this.closeConflictModal();
        this.showTimeoutMessage();
      }
    }, 1000);
  }

  approveLogin(conflictId) {
    window.sessionConflictUserChoice = true; // 사용자가 선택했음을 표시
    this.sendConflictResponse(conflictId, 'APPROVE');

    // API 호출
    fetch(`/api/session-conflict/approve/${conflictId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        this.closeConflictModal();
        this.showLogoutMessage('새로운 로그인이 허용되었습니다. 현재 세션이 종료됩니다.');
        setTimeout(() => {
          window.location.href = '/';
        }, 2000);
      } else {
        alert('처리 중 오류가 발생했습니다: ' + data.message);
      }
    })
    .catch(error => {
      console.error('승인 처리 오류:', error);
      alert('처리 중 오류가 발생했습니다.');
    });
  }

  rejectLogin(conflictId) {
    window.sessionConflictUserChoice = true; // 사용자가 선택했음을 표시
    this.sendConflictResponse(conflictId, 'REJECT');

    // API 호출
    fetch(`/api/session-conflict/reject/${conflictId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        this.closeConflictModal();
        this.showSuccessMessage('새로운 로그인이 차단되었습니다.');
      } else {
        alert('처리 중 오류가 발생했습니다: ' + data.message);
      }
    })
    .catch(error => {
      console.error('차단 처리 오류:', error);
      alert('처리 중 오류가 발생했습니다.');
    });
  }

  sendConflictResponse(conflictId, response) {
    if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
      this.sendMessage({
        type: 'CONFLICT_RESPONSE',
        conflictId: conflictId,
        response: response,
        userId: this.userId
      });
    }
  }

  sendMessage(message) {
    if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
      this.websocket.send(JSON.stringify(message));
    }
  }

  handleConflictResult(message) {
    // 새로 로그인 시도하는 사용자에게 결과 알림
    this.showConflictResultModal(message);
  }

  showConflictResultModal(message) {
    let title, icon, btnClass;

    switch (message.result) {
      case 'APPROVED':
        title = '로그인 승인됨';
        icon = 'fas fa-check-circle text-success';
        btnClass = 'btn-success';
        break;
      case 'REJECTED':
        title = '로그인 거부됨';
        icon = 'fas fa-times-circle text-danger';
        btnClass = 'btn-danger';
        break;
      case 'TIMEOUT':
        title = '자동 로그인됨';
        icon = 'fas fa-clock text-warning';
        btnClass = 'btn-warning';
        break;
    }

    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-body text-center p-4">
                        <i class="${icon} fa-3x mb-3"></i>
                        <h5>${title}</h5>
                        <p>${message.message}</p>
                        <button type="button" class="btn ${btnClass}" onclick="window.location.reload()">
                            확인
                        </button>
                    </div>
                </div>
            </div>
        `;

    document.body.appendChild(modal);
    $(modal).modal('show');
  }

  closeConflictModal() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
    }

    const modal = document.getElementById('sessionConflictModal');
    if (modal) {
      $(modal).modal('hide');
      setTimeout(() => {
        modal.remove();
      }, 500);
    }
  }

  showSuccessMessage(message) {
    this.showToast(message, 'success');
  }

  showTimeoutMessage() {
    this.showLogoutMessage('시간이 초과되어 새로운 로그인이 허용되었습니다. 현재 세션이 종료됩니다.');
    setTimeout(() => {
      window.location.href = '/';
    }, 3000);
  }

  showLogoutMessage(message) {
    this.showToast(message, 'warning');
  }

  showToast(message, type = 'info') {
    // Bootstrap Toast 또는 간단한 알림 구현
    const toast = document.createElement('div');
    toast.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    toast.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 5000);
  }

  handleForceLogout(message) {
    console.log('강제 로그아웃 알림 수신:', message);
    
    // 진행 중인 모달들 정리
    this.closeConflictModal();
    
    // 강제 로그아웃 모달 표시
    const modal = this.createForceLogoutModal(message.message);
    document.body.appendChild(modal);
    $(modal).modal({
      backdrop: 'static',
      keyboard: false
    });
    $(modal).modal('show');
    
    // 3초 후 자동 로그아웃
    setTimeout(() => {
      this.performLogout();
    }, 3000);
  }

  createForceLogoutModal(message) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.id = 'forceLogoutModal';
    modal.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header bg-danger text-white">
            <h5 class="modal-title">
              <i class="fas fa-sign-out-alt"></i>
              세션 종료 알림
            </h5>
          </div>
          <div class="modal-body text-center">
            <div class="mb-3">
              <i class="fas fa-exclamation-circle fa-3x text-warning mb-3"></i>
              <h6>${message}</h6>
            </div>
            
            <div class="alert alert-warning">
              <strong>3초 후 자동으로 로그아웃됩니다.</strong>
            </div>
          </div>
          <div class="modal-footer justify-content-center">
            <button type="button" class="btn btn-danger" onclick="sessionConflictManager.performLogout()">
              <i class="fas fa-sign-out-alt"></i> 지금 로그아웃
            </button>
          </div>
        </div>
      </div>
    `;
    return modal;
  }

  performLogout() {
    // 세션 정리
    this.cleanup();
    
    // 서버 로그아웃 요청 (optional)
    fetch('/api/common/login/logout', {
      method: 'POST',
      credentials: 'same-origin'
    }).catch(error => {
      console.error('로그아웃 요청 실패:', error);
    });
    
    // 홈페이지로 리다이렉트
    window.location.href = '/';
  }

  cleanup() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
    
    if (this.websocket) {
      this.websocket.close();
      this.websocket = null;
    }
  }

  getCurrentUserId() {
    // API를 통해 현재 로그인한 사용자 ID 조회
    return fetch('/api/session-conflict/current-user', {
      method: 'GET',
      credentials: 'same-origin'
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        return data.userId;
      } else {
        console.error('사용자 정보 조회 실패:', data.message);
        return null;
      }
    })
    .catch(error => {
      console.error('사용자 정보 조회 중 오류:', error);
      return null;
    });
  }
}

// 전역 인스턴스 생성
let sessionConflictManager;

// DOM 로드 완료 후 초기화
document.addEventListener('DOMContentLoaded', function () {
  sessionConflictManager = new SessionConflictManager();
});