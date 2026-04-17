# TeamChat - 同事聊天室

一个轻量级的同事间即时聊天网页应用，支持群聊、私聊、图片、文件和表情包。

## 功能特性

- **群聊** - 创建群组，多人实时聊天
- **私聊** - 一对一私密对话
- **图片发送** - 支持发送和预览图片
- **文件传输** - 支持发送各类文件
- **表情包** - 丰富的 Emoji 表情选择器
- **暗色主题** - 舒适的深色界面
- **响应式设计** - 支持桌面和移动端
- **无需配置即可体验** - 默认使用 LocalStorage 本地模式

## 快速开始

### 本地运行

直接用浏览器打开 `index.html` 即可体验本地模式（数据存储在浏览器 LocalStorage 中）。

### 部署到 GitHub Pages

1. 创建一个 GitHub 仓库
2. 将本项目代码推送到仓库
3. 进入仓库 Settings → Pages
4. Source 选择 `main` 分支，目录选 `/ (root)`
5. 保存后等待部署完成
6. 访问 `https://<username>.github.io/<repo-name>/`

### 配置 Firebase（可选，实现多端同步）

默认使用 LocalStorage 模式，所有数据仅存在当前浏览器。如需跨设备同步：

1. 前往 [Firebase Console](https://console.firebase.google.com/) 创建项目
2. 启用以下服务：
   - **Authentication** → 匿名登录
   - **Cloud Firestore** → 创建数据库
   - **Storage** → 创建存储桶
3. 在项目设置中复制 Web 应用配置
4. 编辑 `js/firebase-config.js`，替换为你的配置
5. 将 `USE_FIREBASE` 改为 `true`

```javascript
const firebaseConfig = {
  apiKey: "你的API_KEY",
  authDomain: "你的项目.firebaseapp.com",
  projectId: "你的项目ID",
  storageBucket: "你的项目.appspot.com",
  messagingSenderId: "你的发送者ID",
  appId: "你的应用ID"
};

const USE_FIREBASE = true;
```

## 目录结构

```
chatroom/
├── index.html          # 主页面
├── css/
│   └── style.css       # 样式文件
├── js/
│   ├── firebase-config.js  # Firebase 配置
│   ├── firebase-init.js    # Firebase 初始化
│   ├── emojis.js           # 表情数据
│   └── app.js              # 主应用逻辑
├── assets/             # 静态资源
└── README.md           # 说明文档
```

## 技术栈

- 纯 HTML/CSS/JavaScript，无需构建工具
- Firebase（可选后端）
- LocalStorage（默认本地模式）
- Remix Icon 图标库

## License

MIT
