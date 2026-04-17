// ============================================================
// TeamChat - 主应用逻辑
// 支持 Firebase 模式和 LocalStorage 本地演示模式
// ============================================================

(function() {
  'use strict';

  // ---- 状态 ----
  let currentUser = null;
  let activeChat = null;
  let selectedFile = null;
  let selectedImage = null;
  let selectedColor = '#6C5CE7';
  let currentEmojiCategory = 'smileys';
  let groupSelectedMembers = new Set();

  // ---- 本地存储模式数据 ----
  let localUsers = {};
  let localMessages = {};
  let localChats = [];

  // ---- DOM 引用 ----
  const $ = id => document.getElementById(id);
  const loginScreen = $('login-screen');
  const app = $('app');
  const loginForm = $('login-form');
  const usernameInput = $('username');
  const colorPicker = $('avatar-color-picker');
  const chatList = $('chat-list');
  const messagesContainer = $('messages-container');
  const messageInput = $('message-input');
  const chatName = $('chat-name');
  const chatAvatar = $('chat-avatar');
  const chatStatus = $('chat-status');
  const emptyState = $('empty-state');
  const chatView = $('chat-view');
  const emojiPicker = $('emoji-picker');
  const emojiGrid = $('emoji-grid');
  const filePreview = $('file-preview');
  const filePreviewName = $('file-preview-name');
  const imagePreview = $('image-preview');
  const imagePreviewImg = $('image-preview-img');
  const fileInput = $('file-input');
  const imageInput = $('image-input');
  const infoPanel = $('info-panel');
  const newChatModal = $('new-chat-modal');
  const onlineUsersList = $('online-users-list');
  const groupMembersList = $('group-members-list');
  const searchInput = $('search-input');
  const imageViewer = $('image-viewer');
  const imageViewerImg = $('image-viewer-img');
  const imageViewerDownload = $('image-viewer-download');
  const typingIndicator = $('typing-indicator');

  // ---- 初始化 ----
  function init() {
    if (USE_FIREBASE) {
      initFirebase();
    }
    loadLocalData();
    bindEvents();
    renderEmojiGrid();
    checkSavedUser();
  }

  function checkSavedUser() {
    const saved = localStorage.getItem('teamchat_user');
    if (saved) {
      currentUser = JSON.parse(saved);
      enterChat();
    }
  }

  function loadLocalData() {
    const data = localStorage.getItem('teamchat_data');
    if (data) {
      const parsed = JSON.parse(data);
      localUsers = parsed.users || {};
      localMessages = parsed.messages || {};
      localChats = parsed.chats || [];
    }

    // 如果没有默认群聊，创建一个
    if (localChats.length === 0) {
      const generalChat = {
        id: 'general',
        name: '团队大厅',
        type: 'group',
        members: [],
        avatar: '#6C5CE7',
        createdAt: Date.now()
      };
      localChats.push(generalChat);
      localMessages['general'] = [];
      saveLocalData();
    }
  }

  function saveLocalData() {
    localStorage.setItem('teamchat_data', JSON.stringify({
      users: localUsers,
      messages: localMessages,
      chats: localChats
    }));
  }

  // ---- 事件绑定 ----
  function bindEvents() {
    loginForm.addEventListener('submit', handleLogin);
    colorPicker.addEventListener('click', handleColorPick);
    $('btn-send').addEventListener('click', sendMessage);
    messageInput.addEventListener('keydown', handleInputKeydown);
    messageInput.addEventListener('input', autoResizeInput);
    $('btn-emoji').addEventListener('click', toggleEmojiPicker);
    $('btn-attach').addEventListener('click', () => fileInput.click());
    $('btn-image').addEventListener('click', () => imageInput.click());
    fileInput.addEventListener('change', handleFileSelect);
    imageInput.addEventListener('change', handleImageSelect);
    $('btn-remove-file').addEventListener('click', removeFile);
    $('btn-remove-image').addEventListener('click', removeImage);
    $('btn-new-chat').addEventListener('click', () => newChatModal.classList.remove('hidden'));
    $('btn-close-modal').addEventListener('click', () => newChatModal.classList.add('hidden'));
    $('btn-logout').addEventListener('click', handleLogout);
    $('btn-chat-info').addEventListener('click', toggleInfoPanel);
    $('btn-close-info').addEventListener('click', () => infoPanel.classList.add('hidden'));
    $('btn-close-viewer').addEventListener('click', () => imageViewer.classList.add('hidden'));
    searchInput.addEventListener('input', handleSearch);
    $('btn-create-group').addEventListener('click', createGroup);
    $('btn-mobile-back').addEventListener('click', () => {
      document.querySelector('.sidebar').classList.add('mobile-hidden');
    });

    // 聊天标签切换
    document.querySelectorAll('.chat-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.chat-tabs .tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        renderChatList();
      });
    });

    // 弹窗标签切换
    document.querySelectorAll('.modal-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.modal-tabs .tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.querySelectorAll('.modal-tab-content').forEach(c => c.classList.remove('active'));
        const target = tab.dataset.modalTab;
        $('modal-' + target).classList.add('active');
      });
    });

    // 表情分类切换
    document.querySelectorAll('.emoji-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.emoji-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentEmojiCategory = tab.dataset.category;
        renderEmojiGrid();
      });
    });

    // 图片查看器背景点击关闭
    imageViewer.addEventListener('click', e => {
      if (e.target.classList.contains('image-viewer-overlay')) {
        imageViewer.classList.add('hidden');
      }
    });

    // 点击外部关闭表情选择器
    document.addEventListener('click', e => {
      if (!e.target.closest('#emoji-picker') && !e.target.closest('#btn-emoji')) {
        emojiPicker.classList.add('hidden');
      }
    });
  }

  // ---- 登录 ----
  function handleLogin(e) {
    e.preventDefault();
    const username = usernameInput.value.trim();
    if (!username) return;

    currentUser = {
      id: generateId(),
      name: username,
      color: selectedColor,
      online: true,
      joinedAt: Date.now()
    };

    localUsers[currentUser.id] = currentUser;
    saveLocalData();
    localStorage.setItem('teamchat_user', JSON.stringify(currentUser));
    enterChat();
  }

  function enterChat() {
    loginScreen.classList.add('hidden');
    app.classList.remove('hidden');
    updateCurrentUserInfo();
    renderChatList();
    renderOnlineUsers();
    addSystemMessage('general', `${currentUser.name} 加入了聊天室`);

    // 默认进入团队大厅
    if (localChats.length > 0) {
      selectChat(localChats[0].id);
    }
  }

  function handleLogout() {
    if (currentUser) {
      addSystemMessage('general', `${currentUser.name} 离开了聊天室`);
      localUsers[currentUser.id].online = false;
      saveLocalData();
    }
    localStorage.removeItem('teamchat_user');
    currentUser = null;
    activeChat = null;
    loginScreen.classList.remove('hidden');
    app.classList.add('hidden');
    usernameInput.value = '';
  }

  function handleColorPick(e) {
    const option = e.target.closest('.color-option');
    if (!option) return;
    document.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
    option.classList.add('selected');
    selectedColor = option.dataset.color;
  }

  function updateCurrentUserInfo() {
    $('current-user-name').textContent = currentUser.name;
    const avatar = $('current-user-avatar');
    avatar.style.background = currentUser.color;
    avatar.textContent = currentUser.name[0];
  }

  // ---- 聊天列表 ----
  function renderChatList() {
    const filter = document.querySelector('.chat-tabs .tab.active')?.dataset.tab || 'all';
    const searchTerm = searchInput.value.trim().toLowerCase();

    let filtered = localChats.filter(chat => {
      if (filter === 'group' && chat.type !== 'group') return false;
      if (filter === 'private' && chat.type !== 'private') return false;
      if (searchTerm && !chat.name.toLowerCase().includes(searchTerm)) return false;
      return true;
    });

    // 按最新消息排序
    filtered.sort((a, b) => {
      const aLast = (localMessages[a.id] || []).slice(-1)[0]?.timestamp || 0;
      const bLast = (localMessages[b.id] || []).slice(-1)[0]?.timestamp || 0;
      return bLast - aLast;
    });

    chatList.innerHTML = filtered.map(chat => {
      const messages = localMessages[chat.id] || [];
      const lastMsg = messages.slice(-1)[0];
      let lastText = '暂无消息';
      let lastTime = '';
      if (lastMsg) {
        if (lastMsg.type === 'text') lastText = lastMsg.content;
        else if (lastMsg.type === 'image') lastText = '📷 图片';
        else if (lastMsg.type === 'file') lastText = `📎 ${lastMsg.fileName}`;
        else if (lastMsg.type === 'system') lastText = lastMsg.content;
        lastTime = formatTime(lastMsg.timestamp);
      }

      const isActive = activeChat === chat.id;
      const unread = getUnreadCount(chat.id);

      return `
        <div class="chat-item ${isActive ? 'active' : ''}" data-chat-id="${chat.id}" onclick="window._selectChat('${chat.id}')">
          <div class="avatar" style="background:${chat.avatar}">${chat.type === 'group' ? chat.name[0] : chat.name[0]}</div>
          <div class="chat-item-info">
            <div class="chat-item-name">${escapeHtml(chat.name)}</div>
            <div class="chat-item-last">${escapeHtml(lastText)}</div>
          </div>
          <div class="chat-item-meta">
            <span class="chat-item-time">${lastTime}</span>
            ${unread > 0 ? `<span class="unread-badge">${unread}</span>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  window._selectChat = function(chatId) {
    selectChat(chatId);
  };

  function selectChat(chatId) {
    activeChat = chatId;
    const chat = localChats.find(c => c.id === chatId);
    if (!chat) return;

    // 标记已读
    markAsRead(chatId);

    // 更新头部
    chatName.textContent = chat.name;
    chatAvatar.style.background = chat.avatar;
    chatAvatar.textContent = chat.type === 'group' ? chat.name[0] : chat.name[0];

    if (chat.type === 'group') {
      const memberCount = chat.members.length + 1; // +1 自己
      chatStatus.textContent = `${memberCount} 位成员`;
    } else {
      const otherUser = localUsers[chat.members[0]];
      chatStatus.textContent = otherUser?.online ? '在线' : '离线';
    }

    // 显示聊天视图
    emptyState.classList.add('hidden');
    chatView.classList.remove('hidden');

    renderMessages(chatId);
    renderChatList();
    renderInfoPanel();

    // 移动端
    document.querySelector('.sidebar').classList.add('mobile-hidden');
  }

  // ---- 消息渲染 ----
  function renderMessages(chatId) {
    const messages = localMessages[chatId] || [];
    let html = '';
    let lastDate = '';

    messages.forEach(msg => {
      const date = new Date(msg.timestamp).toLocaleDateString('zh-CN');
      if (date !== lastDate) {
        lastDate = date;
        html += `<div class="date-divider"><span>${date}</span></div>`;
      }

      if (msg.type === 'system') {
        html += `<div class="system-message"><span>${escapeHtml(msg.content)}</span></div>`;
        return;
      }

      const isOwn = msg.senderId === currentUser.id;
      const senderName = msg.senderName || '未知用户';
      const senderColor = msg.senderColor || '#6C5CE7';

      html += `<div class="message-group ${isOwn ? 'own' : ''}">`;

      if (!isOwn) {
        html += `<div class="message-avatar" style="background:${senderColor}">${senderName[0]}</div>`;
      }

      html += `<div class="message-content">`;

      // 群聊显示发送者名
      if (!isOwn) {
        html += `<div class="message-sender">${escapeHtml(senderName)}</div>`;
      }

      // 消息内容
      if (msg.type === 'text') {
        html += `<div class="message-bubble">${formatMessageContent(msg.content)}</div>`;
      } else if (msg.type === 'image') {
        html += `<div class="message-bubble"><img class="message-image" src="${msg.content}" alt="图片" onclick="window._viewImage('${msg.content}')"></div>`;
      } else if (msg.type === 'file') {
        html += `
          <div class="message-bubble">
            <a class="message-file" href="${msg.content}" download="${escapeHtml(msg.fileName)}">
              <i class="ri-file-3-line"></i>
              <div class="message-file-info">
                <div class="message-file-name">${escapeHtml(msg.fileName)}</div>
                <div class="message-file-size">${msg.fileSize || ''}</div>
              </div>
              <i class="ri-download-line"></i>
            </a>
          </div>
        `;
      }

      html += `<div class="message-time">${formatTime(msg.timestamp)}</div>`;
      html += `</div></div>`;
    });

    messagesContainer.innerHTML = html;
    scrollToBottom();
  }

  function formatMessageContent(text) {
    // 转义 HTML
    let formatted = escapeHtml(text);
    // URL 自动链接
    formatted = formatted.replace(
      /(https?:\/\/[^\s]+)/g,
      '<a href="$1" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">$1</a>'
    );
    return formatted;
  }

  // ---- 发送消息 ----
  function sendMessage() {
    const text = messageInput.value.trim();
    if (!activeChat) return;
    if (!text && !selectedFile && !selectedImage) return;

    if (selectedImage) {
      addMessage(activeChat, {
        type: 'image',
        content: selectedImage.data,
        fileName: selectedImage.name,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderColor: currentUser.color,
        timestamp: Date.now()
      });
      removeImage();
    } else if (selectedFile) {
      addMessage(activeChat, {
        type: 'file',
        content: selectedFile.data,
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderColor: currentUser.color,
        timestamp: Date.now()
      });
      removeFile();
    }

    if (text) {
      addMessage(activeChat, {
        type: 'text',
        content: text,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderColor: currentUser.color,
        timestamp: Date.now()
      });
    }

    messageInput.value = '';
    messageInput.style.height = 'auto';
  }

  function addMessage(chatId, msg) {
    if (!localMessages[chatId]) localMessages[chatId] = [];
    localMessages[chatId].push(msg);
    saveLocalData();
    if (activeChat === chatId) {
      renderMessages(chatId);
    }
    renderChatList();
  }

  function addSystemMessage(chatId, text) {
    addMessage(chatId, {
      type: 'system',
      content: text,
      timestamp: Date.now()
    });
  }

  function handleInputKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function autoResizeInput() {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
  }

  // ---- 文件/图片处理 ----
  function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      selectedFile = {
        name: file.name,
        size: formatFileSize(file.size),
        data: ev.target.result
      };
      filePreviewName.textContent = file.name;
      filePreview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
    fileInput.value = '';
  }

  function handleImageSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      selectedImage = {
        name: file.name,
        data: ev.target.result
      };
      imagePreviewImg.src = ev.target.result;
      imagePreview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
    imageInput.value = '';
  }

  function removeFile() {
    selectedFile = null;
    filePreview.classList.add('hidden');
  }

  function removeImage() {
    selectedImage = null;
    imagePreview.classList.add('hidden');
  }

  // ---- 表情 ----
  function toggleEmojiPicker() {
    emojiPicker.classList.toggle('hidden');
  }

  function renderEmojiGrid() {
    const emojis = EMOJI_DATA[currentEmojiCategory] || [];
    emojiGrid.innerHTML = emojis.map(e =>
      `<span onclick="window._insertEmoji('${e}')">${e}</span>`
    ).join('');
  }

  window._insertEmoji = function(emoji) {
    messageInput.value += emoji;
    messageInput.focus();
  };

  // ---- 图片查看 ----
  window._viewImage = function(src) {
    imageViewerImg.src = src;
    imageViewerDownload.href = src;
    imageViewer.classList.remove('hidden');
  };

  // ---- 搜索 ----
  function handleSearch() {
    renderChatList();
  }

  // ---- 新建聊天 ----
  function renderOnlineUsers() {
    // 演示用的模拟用户
    const demoUsers = [
      { id: 'demo1', name: '小明', color: '#00B894', online: true },
      { id: 'demo2', name: '小红', color: '#E84393', online: true },
      { id: 'demo3', name: '大壮', color: '#0984E3', online: false },
      { id: 'demo4', name: '阿花', color: '#E17055', online: true },
      { id: 'demo5', name: '老王', color: '#FDCB6E', online: false },
    ];

    // 合并到本地用户
    demoUsers.forEach(u => {
      if (!localUsers[u.id]) {
        localUsers[u.id] = u;
      }
    });
    saveLocalData();

    const users = Object.values(localUsers).filter(u => u.id !== currentUser?.id);

    const renderList = (container, selectable) => {
      container.innerHTML = users.map(u => `
        <div class="user-list-item ${selectable && groupSelectedMembers.has(u.id) ? 'selected' : ''}"
             data-user-id="${u.id}"
             onclick="window._${selectable ? 'toggleGroupMember' : 'startPrivateChat'}('${u.id}')">
          <div class="avatar" style="background:${u.color}">${u.name[0]}</div>
          <div>
            <div class="user-name">${escapeHtml(u.name)}</div>
            <div class="user-status">${u.online ? '🟢 在线' : '⚫ 离线'}</div>
          </div>
          ${selectable ? '<i class="ri-check-line check-mark"></i>' : ''}
        </div>
      `).join('');
    };

    renderList(onlineUsersList, false);
    renderList(groupMembersList, true);
  }

  window._startPrivateChat = function(userId) {
    const user = localUsers[userId];
    if (!user) return;

    // 检查是否已存在私聊
    const existing = localChats.find(c =>
      c.type === 'private' &&
      c.members.includes(userId) &&
      c.members.length === 1
    );

    if (existing) {
      selectChat(existing.id);
      newChatModal.classList.add('hidden');
      return;
    }

    // 创建新私聊
    const chatId = 'private_' + generateId();
    const newChat = {
      id: chatId,
      name: user.name,
      type: 'private',
      members: [userId],
      avatar: user.color,
      createdAt: Date.now()
    };
    localChats.push(newChat);
    localMessages[chatId] = [];
    saveLocalData();

    selectChat(chatId);
    newChatModal.classList.add('hidden');
    renderChatList();
  };

  window._toggleGroupMember = function(userId) {
    if (groupSelectedMembers.has(userId)) {
      groupSelectedMembers.delete(userId);
    } else {
      groupSelectedMembers.add(userId);
    }
    renderOnlineUsers();
  };

  function createGroup() {
    const name = $('group-name').value.trim();
    if (!name) {
      $('group-name').focus();
      return;
    }

    const chatId = 'group_' + generateId();
    const newChat = {
      id: chatId,
      name: name,
      type: 'group',
      members: Array.from(groupSelectedMembers),
      avatar: selectedColor,
      createdAt: Date.now()
    };
    localChats.push(newChat);
    localMessages[chatId] = [];
    saveLocalData();

    addSystemMessage(chatId, `${currentUser.name} 创建了群聊「${name}」`);

    groupSelectedMembers.clear();
    $('group-name').value = '';
    newChatModal.classList.add('hidden');
    selectChat(chatId);
    renderChatList();
  }

  // ---- 信息面板 ----
  function toggleInfoPanel() {
    infoPanel.classList.toggle('hidden');
    if (!infoPanel.classList.contains('hidden')) {
      renderInfoPanel();
    }
  }

  function renderInfoPanel() {
    if (!activeChat) return;
    const chat = localChats.find(c => c.id === activeChat);
    if (!chat) return;

    const body = $('info-panel-body');
    let html = '';

    // 群聊成员
    if (chat.type === 'group') {
      html += `<div class="info-section">
        <h4>成员 (${chat.members.length + 1})</h4>
        <div class="member-item">
          <div class="avatar" style="background:${currentUser.color}">${currentUser.name[0]}</div>
          <span>${escapeHtml(currentUser.name)} (你)</span>
        </div>`;

      chat.members.forEach(memberId => {
        const member = localUsers[memberId];
        if (member) {
          html += `<div class="member-item">
            <div class="avatar" style="background:${member.color}">${member.name[0]}</div>
            <span>${escapeHtml(member.name)}</span>
          </div>`;
        }
      });

      html += '</div>';
    } else {
      // 私聊对方信息
      const otherUser = localUsers[chat.members[0]];
      if (otherUser) {
        html += `<div class="info-section">
          <h4>联系人</h4>
          <div class="member-item">
            <div class="avatar" style="background:${otherUser.color}">${otherUser.name[0]}</div>
            <span>${escapeHtml(otherUser.name)}</span>
          </div>
        </div>`;
      }
    }

    // 共享文件
    const messages = localMessages[activeChat] || [];
    const files = messages.filter(m => m.type === 'file');
    const images = messages.filter(m => m.type === 'image');

    if (images.length > 0) {
      html += `<div class="info-section"><h4>图片 (${images.length})</h4>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">`;
      images.forEach(m => {
        html += `<img src="${m.content}" style="width:100%;border-radius:6px;cursor:pointer" onclick="window._viewImage('${m.content}')">`;
      });
      html += '</div></div>';
    }

    if (files.length > 0) {
      html += `<div class="info-section"><h4>文件 (${files.length})</h4>`;
      files.forEach(m => {
        html += `<a class="message-file" href="${m.content}" download="${escapeHtml(m.fileName)}" style="margin-bottom:8px">
          <i class="ri-file-3-line"></i>
          <div class="message-file-info">
            <div class="message-file-name">${escapeHtml(m.fileName)}</div>
          </div>
        </a>`;
      });
      html += '</div>';
    }

    body.innerHTML = html;
  }

  // ---- 未读计数 ----
  function getUnreadCount(chatId) {
    if (chatId === activeChat) return 0;
    const key = `teamchat_read_${chatId}`;
    const lastRead = parseInt(localStorage.getItem(key) || '0');
    const messages = localMessages[chatId] || [];
    return messages.filter(m => m.timestamp > lastRead && m.type !== 'system').length;
  }

  function markAsRead(chatId) {
    const messages = localMessages[chatId] || [];
    const last = messages.slice(-1)[0];
    if (last) {
      localStorage.setItem(`teamchat_read_${chatId}`, last.timestamp.toString());
    }
  }

  // ---- 工具函数 ----
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    });
  }

  // ---- 模拟其他用户消息（演示用） ----
  function simulateDemoMessages() {
    const demoReplies = [
      '收到！👍',
      '好的，我看看',
      '没问题，马上处理',
      '这个方案不错',
      '我同意',
      '稍等，我确认一下',
      '谢谢分享！',
      '今天天气真好 😄',
      '午餐吃什么？',
      '下午开会别忘了',
    ];

    // 随机在团队大厅发消息
    function randomMessage() {
      const demoUserIds = ['demo1', 'demo2', 'demo3', 'demo4', 'demo5'];
      const onlineDemoUsers = demoUserIds.filter(id => localUsers[id]?.online);
      if (onlineDemoUsers.length === 0) return;

      const userId = onlineDemoUsers[Math.floor(Math.random() * onlineDemoUsers.length)];
      const user = localUsers[userId];
      const text = demoReplies[Math.floor(Math.random() * demoReplies.length)];

      addMessage('general', {
        type: 'text',
        content: text,
        senderId: userId,
        senderName: user.name,
        senderColor: user.color,
        timestamp: Date.now()
      });
    }

    // 每 15-45 秒随机发一条
    function scheduleNext() {
      const delay = 15000 + Math.random() * 30000;
      setTimeout(() => {
        randomMessage();
        scheduleNext();
      }, delay);
    }

    scheduleNext();
  }

  // ---- 启动 ----
  init();

  // 登录后开始模拟
  const origEnter = enterChat;
  const _enterChat = enterChat;
  // 我们重写 enterChat 不太好，用事件监听替代
  const _origLogin = handleLogin;

  // 简单方案：检测登录后启动模拟
  loginForm.addEventListener('submit', () => {
    setTimeout(simulateDemoMessages, 2000);
  });

  if (currentUser) {
    setTimeout(simulateDemoMessages, 3000);
  }

})();
