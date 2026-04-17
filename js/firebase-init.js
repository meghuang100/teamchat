// Firebase 初始化
let db, storage, auth;
let firebaseReady = false;

function initFirebase() {
  if (typeof firebase === 'undefined') {
    console.warn('Firebase SDK 未加载，使用本地模式');
    return false;
  }

  if (!firebaseConfig || firebaseConfig.apiKey === 'YOUR_API_KEY') {
    console.warn('Firebase 未配置，使用本地模式');
    return false;
  }

  try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    storage = firebase.storage();
    auth = firebase.auth();
    firebaseReady = true;
    return true;
  } catch (e) {
    console.error('Firebase 初始化失败:', e);
    return false;
  }
}
