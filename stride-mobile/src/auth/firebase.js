import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Reusing keys from desktop project
const firebaseConfig = {
  apiKey: "AIzaSyCoifSvwPNg8YBGbZII-N4aWQ3ZjJYQxxU",
  authDomain: "stride-7424a.firebaseapp.com",
  projectId: "stride-7424a",
  appId: "1:105297902094:web:7d8f3fe8646094f6e15a5f",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
