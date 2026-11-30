import { useEffect } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { LinearGradient } from "expo-linear-gradient";
import { GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { colors, fontFamily, radius, lazySheet, useTheme } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() { useTheme();
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? "";

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientId,
  });

  useEffect(() => {
    const run = async () => {
      if (response?.type !== "success") return;
      const idToken = response.params.id_token;
      if (!idToken || !auth) return;
      const cred = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, cred);
      router.replace("/(tabs)");
    };
    void run();
  }, [response]);

  return (
    <LinearGradient colors={["#0c0a1a", "#1e1b4b", colors.bg]} style={styles.grad} start={{ x: 0.2, y: 0 }} end={{ x: 1, y: 1 }}>
      <View style={styles.glow} />
      <Text style={styles.logo}>STRIDE</Text>
      <Text style={styles.sub}>One account. Tasks, habits, and notes in sync.</Text>
      <Pressable
        style={[styles.btn, (!request || !isFirebaseConfigured || !webClientId) && styles.disabled]}
        disabled={!request || !isFirebaseConfigured || !webClientId}
        onPress={() => {
          if (!webClientId) {
            Alert.alert("Missing client ID", "Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID for Google sign-in.");
            return;
          }
          void promptAsync();
        }}
      >
        <View style={styles.btnInner}>
          <LucideIcon name="logo-google" size={20} color="#1f2937" />
          <Text style={styles.btnText}>Sign in with Google</Text>
        </View>
      </Pressable>
      {!isFirebaseConfigured && <Text style={styles.hint}>Add EXPO_PUBLIC_FIREBASE_* in your env.</Text>}
    </LinearGradient>
  );
}

const styles = lazySheet(() => ({
  grad: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  glow: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(99,102,241,0.25)",
    top: "18%",
    opacity: 0.6,
  },
  logo: {
    fontFamily: fontFamily.extrabold,
    fontSize: 40,
    letterSpacing: 6,
    color: "#fff",
  },
  sub: {
    fontFamily: fontFamily.regular,
    marginTop: 16,
    color: "rgba(248,250,252,0.78)",
    textAlign: "center",
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 300,
  },
  btn: {
    marginTop: 36,
    backgroundColor: "#fff",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: radius.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 10,
  },
  disabled: { opacity: 0.45 },
  btnInner: { flexDirection: "row", alignItems: "center", gap: 10 },
  btnText: { fontFamily: fontFamily.bold, color: "#111827", fontSize: 16 },
  hint: { marginTop: 20, fontFamily: fontFamily.medium, color: "#fbbf24", fontSize: 12, textAlign: "center" },
}));

