// ============================================================
// Firebase 配置 - 请替换为你自己的 Firebase 项目信息
// ============================================================
// 1. 前往 https://console.firebase.google.com/ 创建项目
// 2. 启用 Authentication (匿名登录)
// 3. 启用 Cloud Firestore
// 4. 启用 Storage
// 5. 将下面的配置替换为你项目的配置
// ============================================================

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// 是否使用 Firebase（设为 false 则使用 LocalStorage 模式，无需配置 Firebase 即可体验）
const USE_FIREBASE = false;
