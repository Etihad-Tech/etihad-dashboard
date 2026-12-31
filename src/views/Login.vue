<template>
  <div class="login relative min-h-screen flex items-center justify-center bg-brand-800 px-4 py-8">
    <div class="login-pattern absolute inset-0" aria-hidden="true"></div>

    <div class="relative w-full max-w-sm rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(16,33,27,0.45)]">
      <div class="bg-brand-800 flex justify-center py-9">
        <h1><img src="/brand/logo-h-gold.svg" alt="E’TIQOD" width="224" height="62" class="w-56 h-auto" /></h1>
      </div>

      <form class="space-y-4 p-7 bg-white" @submit.prevent="handleLogin">
        <div>
          <label class="label" for="login-user">Login</label>
          <input id="login-user" v-model="username" type="text" required autofocus autocomplete="username" autocapitalize="none" class="input h-11" />
        </div>
        <div>
          <label class="label" for="login-pass">Parol</label>
          <input id="login-pass" v-model="password" type="password" required autocomplete="current-password" class="input h-11" />
        </div>

        <p v-if="error" class="error-text" role="alert">{{ error }}</p>

        <button type="submit" :disabled="loading" class="btn btn-primary w-full h-11">
          {{ loading ? 'Kirish...' : 'Kirish' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    const success = await auth.login(username.value, password.value)
    if (success) {
      router.push('/')
    } else {
      error.value = "Login yoki parol noto'g'ri"
    }
  } catch {
    error.value = "Server bilan bog'lanib bo'lmadi"
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* The brand's girih, Champagne Gold on Deep Forest. It stays around the card: letters and
   the logo never lie on it. */
.login-pattern {
  background: url('/brand/naqsh-forest-gold.svg') center / 140px;
  opacity: 0.3;
}
</style>
