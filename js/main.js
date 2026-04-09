const CLIENT_ID = window.CONFIG?.CLIENT_ID || '1434122651122667630'
const REDIRECT_URI = window.CONFIG?.REDIRECT_URI || window.location.origin
const REQUIRED_GUILD_ID = '1424061531129122979'
const reqRole = '1424061531129122984'
const blacklistRoleID = '1438267432803504210'
const blackListRedirectPage = '/appeal'
const specialRoleLogKeyPrefix = 'special_role_log_sent'

const MEMBERSHIP_CACHE_KEY = 'discord_membership_cache_v1'
const MEMBERSHIP_CACHE_TTL = 10 * 60 * 1000

let discordUser = null

const _SEC = (() => {
  const _fp = () => {
    const ua = navigator.userAgent
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    const lang = navigator.language
    return `TRUST-CFW|${ua}|${tz}|${lang}|v3`
  }
  const _e = new TextEncoder()
  const _d = new TextDecoder()

  async function _key() {
    const raw = await crypto.subtle.digest('SHA-256', _e.encode(_fp()))
    return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, [
      'encrypt',
      'decrypt',
    ])
  }

  async function _enc(plain) {
    try {
      const k = await _key()
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const ct = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        k,
        _e.encode(plain),
      )
      const b = new Uint8Array(12 + ct.byteLength)
      b.set(iv)
      b.set(new Uint8Array(ct), 12)
      return btoa(String.fromCharCode(...b))
    } catch {
      return null
    }
  }

  async function _dec(cipher) {
    try {
      const b = Uint8Array.from(atob(cipher), (c) => c.charCodeAt(0))
      const ct = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b.slice(0, 12) },
        await _key(),
        b.slice(12),
      )
      return _d.decode(ct)
    } catch {
      return null
    }
  }

  const _cache = {}

  return {
    async set(k, v) {
      const enc = await _enc(v)
      if (enc) {
        localStorage.setItem(k, enc)
        _cache[k] = v
      }
    },
    async get(k) {
      if (_cache[k] !== undefined) return _cache[k]
      const raw = localStorage.getItem(k)
      if (!raw) return null
      const dec = await _dec(raw)
      if (dec !== null) {
        _cache[k] = dec
        return dec
      }
      _cache[k] = raw
      return raw
    },
    del(k) {
      delete _cache[k]
      localStorage.removeItem(k)
    },
  }
})()

function getMembershipCache(options = {}) {
  const { allowExpired = false } = options
  try {
    const raw = sessionStorage.getItem(MEMBERSHIP_CACHE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return null
    const age = Date.now() - (data.timestamp || 0)
    if (!allowExpired && (!data.timestamp || age > MEMBERSHIP_CACHE_TTL)) {
      return null
    }
    return data
  } catch (err) {
    console.warn('Failed to read membership cache', err)
    return null
  }
}

function setMembershipCache(update = {}) {
  try {
    const existing = (() => {
      const raw = sessionStorage.getItem(MEMBERSHIP_CACHE_KEY)
      if (!raw) return {}
      const parsed = JSON.parse(raw)
      return typeof parsed === 'object' && parsed ? parsed : {}
    })()
    const data = {
      ...existing,
      ...update,
      timestamp: Date.now(),
    }
    sessionStorage.setItem(MEMBERSHIP_CACHE_KEY, JSON.stringify(data))
    return data
  } catch (err) {
    console.warn('Failed to write membership cache', err)
    return null
  }
}

function clearMembershipCache() {
  try {
    sessionStorage.removeItem(MEMBERSHIP_CACHE_KEY)
  } catch (err) {
    console.warn('Failed to clear membership cache', err)
  }
}

async function sendSpecialRoleLog(user) {
  if (!user) return
  const pagePath = window.location.pathname || '/'
  const cacheKey = `${specialRoleLogKeyPrefix}_${user.id}_${pagePath}`
  if (sessionStorage.getItem(cacheKey)) return

  try {
    const response = await fetch('/api/special-role-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user: {
          id: user.id,
          username: user.username,
          discriminator: user.discriminator,
          avatar: user.avatar,
        },
        pagePath: pagePath,
      }),
    })
    if (response.ok) {
      sessionStorage.setItem(cacheKey, '1')
    }
  } catch (err) {
    console.error('Failed to send special role log', err)
  }
}

function getFingerprint() {
  const userAgent = navigator.userAgent
  const platform = navigator.platform || 'Unknown'
  const screenWidth = screen.width || 0
  const screenHeight = screen.height || 0
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown'
  const language = navigator.language || navigator.userLanguage || 'Unknown'

  let platformInfo = platform
  if (platform.includes('Win')) {
    platformInfo = platform.includes('64') ? 'Win64' : 'Win32'
  }

  const timezoneParts = timezone.split('/')
  const timezoneLocation =
    timezoneParts.length > 1 ? timezoneParts[1] : timezone

  const langParts = language.split('-')
  const langCode = langParts[0] || 'en'
  const regionCode = langParts[1] || ''

  const fingerprint = `${userAgent}-${platformInfo}-${screenWidth}x${screenHeight}-${timezoneLocation}/${langCode}${regionCode ? '-' + regionCode : ''}`
  return fingerprint
}

async function trackEvent(eventType, eventData = {}) {
  try {
    let ipAddress = 'Unknown'
    try {
      const ipResponse = await fetch('/api/visitor-info')
      if (ipResponse.ok) {
        const ipData = await ipResponse.json()
        let ip = ipData.ip || 'Unknown'

        if (ip && ip !== 'Unknown') {
          ip = ip.replace(/^::ffff:/, '').trim()

          if (ip.includes(':') && ip.split(':').length === 2) {
            const parts = ip.split(':')

            if (parts[1].match(/^\d+$/)) {
              ip = parts[0]
            }
          }

          ip = ip.trim()
        }

        ipAddress = ip || 'Unknown'
      }
    } catch (error) {
      console.error('Failed to get IP:', error)
    }

    const user = getUser()
    const userInfo = user
      ? {
          username: user.username,
          discriminator:
            user.discriminator && user.discriminator !== '0'
              ? '#' + user.discriminator
              : '',
          id: user.id,
        }
      : null

    const pagePath = window.location.pathname || '/'
    const fingerprint = getFingerprint()
    const timestamp = new Date()

    let usernameField = 'Guest'
    if (userInfo) {
      usernameField = `${userInfo.username}${userInfo.discriminator} | <@${userInfo.id}>`
    }

    const embed = {
      title: `Visitor In: ${pagePath}`,
      color: 0xb8860b,
      description: `IP Address: ${ipAddress}\nUsername: ${usernameField}\nFingerprint: ${fingerprint}`,
      timestamp: timestamp.toISOString(),
    }

    await fetch('/api/track-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ embeds: [embed] }),
    })
  } catch (error) {
    console.error('Tracker error:', error)
  }
}

function getEventTitle(eventType) {
  const titles = {
    page_view: 'مشاهدة صفحة',
    rules_open: 'فتح صفحة القوانين',
    apply_open: 'فتح صفحة التقديم',
    login_success: 'تسجيل دخول ناجح',
    login_fail: 'فشل تسجيل الدخول',
    apply_submit: 'تقديم طلب',
    logout: 'تسجيل خروج',
  }
  return titles[eventType] || eventType
}

function getEventColor(eventType) {
  const colors = {
    page_view: 0x3498db,
    rules_open: 0x9b59b6,
    apply_open: 0xe67e22,
    login_success: 0x2ecc71,
    login_fail: 0xe74c3c,
    apply_submit: 0x942224,
    logout: 0x95a5a6,
  }
  return colors[eventType] || 0x3498db
}

function generateVerifier() {
  let charset =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  let verifier = ''
  const len = 128
  for (let i = 0; i < len; i++) {
    verifier += charset.charAt(Math.floor(Math.random() * charset.length))
  }
  return verifier
}

async function generateChallenge(verifier) {
  const encoder = new TextEncoder()
  const data = encoder.encode(verifier)
  const digest = await window.crypto.subtle.digest('SHA-256', data)
  return btoa(String.fromCharCode.apply(null, new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

async function login() {
  const verifier = generateVerifier()
  const challenge = await generateChallenge(verifier)
  localStorage.setItem('code_verifier', verifier)
  const encodedRedirectUri = encodeURIComponent(REDIRECT_URI)

  const scopes = ['identify', 'email', 'guilds', 'guilds.members.read'].join(
    '+',
  )
  const authUrl = `https://discord.com/oauth2/authorize?client_id=${CLIENT_ID}&response_type=code&redirect_uri=${encodedRedirectUri}&scope=${scopes}&code_challenge=${challenge}&code_challenge_method=S256`
  window.location.href = authUrl
}

function showDiscordGuildModal() {
  let modal = document.getElementById('discordGuildModal')
  if (!modal) {
    modal = document.createElement('div')
    modal.id = 'discordGuildModal'
    modal.innerHTML = `
            <div style="position:fixed;z-index:9999;left:0;top:0;width:100vw;height:100vh;background:rgba(0,0,0,0.62);backdrop-filter:blur(2.7px);display:flex;align-items:center;justify-content:center;">
                <div style="background:rgba(44, 36, 34, 0.64);border-radius:18px;max-width:98vw;width:390px;box-shadow:0 2px 32px #0008, 0 0 0 0 #0000;border:1.5px solid rgba(148,34,36,0.39);text-align:center;padding:36px 20px 30px 20px;font-family:'Cairo',sans-serif;position:relative;backdrop-filter:blur(3px);">
                    <img src='/assest/trustLogo.png' style='border-radius:16px;width:72px;height:72px;margin-bottom:15px;border:2px solid #942224;background:#22191b;'>
                    <div style='font-weight:bold;font-size:1.17rem;margin-bottom:13px;color:#fff;letter-spacing:-1px;'>يجب عليك الانضمام إلى سيرفر الديسكورد</div>
                    <a href='/discord' target='_blank' style='display:block;margin:12px 0 23px 0;background:linear-gradient(92deg,#942224_0%,#a82828_97%);color:white;font-weight:bold;padding:11px 0 10px 0;border-radius:9px;text-decoration:none;transition:.18s;box-shadow:0 1.5px 7px #94222416;border:1.2px solid #942224;outline:none;font-size:17px;letter-spacing:-0.5px;'>انضم إلى Discord<br><span style='font-size:93%;opacity:.86;font-weight: normal;'>discord.gg/discord</span></a>
                    <button onclick="document.getElementById('discordGuildModal').remove()" style="margin-top:.5rem;border:none;background:rgba(148,34,36,0.15);color:#fff;font-weight:bold;padding:7px 32px 8px 32px;font-size:1rem;font-family:inherit;border-radius:7px;box-shadow:0 1.2px 7px #94222410;border:1.1px solid #942224;cursor:pointer;transition:.18s;">إغلاق</button>
                </div>
            </div>
        `
    document.body.appendChild(modal)
  }
}

async function isUserInRequiredGuild() {
  try {
    const cached = getMembershipCache()
    if (cached && typeof cached.inGuild === 'boolean') {
      const age = Date.now() - cached.timestamp
      if (age <= MEMBERSHIP_CACHE_TTL) {
        return cached.inGuild
      }
    }
    const accessToken = await _SEC.get('access_token')
    if (!accessToken) return false
    const resp = await fetch('https://discord.com/api/users/@me/guilds', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!resp.ok) {
      const stale = getMembershipCache({ allowExpired: true })
      if (stale && stale.inGuild === true) {
        return true
      }
      return false
    }
    const guilds = await resp.json()
    if (!Array.isArray(guilds)) {
      const stale = getMembershipCache({ allowExpired: true })
      if (stale && stale.inGuild === true) {
        return true
      }
      return false
    }
    const inGuild = guilds.some((g) => String(g.id) === REQUIRED_GUILD_ID)
    setMembershipCache({ inGuild })
    return inGuild
  } catch (e) {
    console.error('Guild check failed:', e)
    const stale = getMembershipCache({ allowExpired: true })
    if (stale && stale.inGuild === true) {
      return true
    }
    return false
  }
}

async function doesUserHaveRequiredRole() {
  try {
    if (!reqRole) return true
    const cached = getMembershipCache()
    if (cached && typeof cached.hasRole === 'boolean') {
      const age = Date.now() - cached.timestamp
      if (age <= MEMBERSHIP_CACHE_TTL) {
        return cached.hasRole
      }
    }
    const accessToken = await _SEC.get('access_token')
    if (!accessToken) return false
    const resp = await fetch(
      `https://discord.com/api/users/@me/guilds/${REQUIRED_GUILD_ID}/member`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    )
    if (!resp.ok) {
      const stale = getMembershipCache({ allowExpired: true })
      if (stale && stale.hasRole === true) {
        return true
      }
      return false
    }
    const member = await resp.json()
    const roles = Array.isArray(member.roles) ? member.roles.map(String) : []
    const hasRole = roles.includes(String(reqRole))
    setMembershipCache({ hasRole, inGuild: true })
    return hasRole
  } catch (e) {
    console.error('Role check failed:', e)
    const stale = getMembershipCache({ allowExpired: true })
    if (stale && stale.hasRole === true) {
      return true
    }
    return false
  }
}

async function doesUserHaveSpecialRole() {
  try {
    if (!blacklistRoleID) return false
    const cached = getMembershipCache()
    if (cached && typeof cached.hasSpecialRole === 'boolean') {
      const age = Date.now() - cached.timestamp
      if (age <= MEMBERSHIP_CACHE_TTL) {
        return cached.hasSpecialRole
      }
    }
    const accessToken = await _SEC.get('access_token')
    if (!accessToken) return false
    const resp = await fetch(
      `https://discord.com/api/users/@me/guilds/${REQUIRED_GUILD_ID}/member`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    )
    if (!resp.ok) {
      const stale = getMembershipCache({ allowExpired: true })
      if (stale && stale.hasSpecialRole === true) {
        return true
      }
      return false
    }
    const member = await resp.json()
    const roles = Array.isArray(member.roles) ? member.roles.map(String) : []
    const hasSpecialRole = roles.includes(String(blacklistRoleID))
    setMembershipCache({ hasSpecialRole, inGuild: true })
    return hasSpecialRole
  } catch (e) {
    console.error('Special role check failed:', e)
    const stale = getMembershipCache({ allowExpired: true })
    if (stale && stale.hasSpecialRole === true) {
      return true
    }
    return false
  }
}

async function guardApplyAccess() {
  const user = getUser()
  if (!user) {
    alert('يجب تسجيل الدخول أولاً')
    window.location.href = '/login'
    return false
  }
  const inGuild = await isUserInRequiredGuild()
  if (!inGuild) {
    showDiscordGuildModal()
    return false
  }
  const hasRole = await doesUserHaveRequiredRole()
  if (!hasRole) {
    alert('لا تملك الرول المطلوبة لفتح صفحة التقديم.')
    return false
  }
  return true
}

function logout() {
  try {
    const user = getUser()
    ;(async () => {
      try {
        if (user) {
          let ip = 'Unknown'
          try {
            const r = await fetch('/api/visitor-info')
            if (r.ok) {
              const d = await r.json()
              ip = (d.ip || 'Unknown').toString()
            }
          } catch (e) {}

          const discriminator =
            user.discriminator && user.discriminator !== '0'
              ? '#' + user.discriminator
              : ''
          const avatarUrl = user.avatar
            ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=256`
            : `https://cdn.discordapp.com/embed/avatars/${(user.discriminator || 0) % 5}.png`

          const logoutEmbed = {
            title: '🚪 Logout from site',
            color: 0xe74c3c,
            fields: [
              {
                name: 'Username',
                value: `${user.username}${discriminator}`,
                inline: false,
              },
              { name: 'Discord ID', value: `<@${user.id}>`, inline: false },
              { name: 'IP Address', value: ip, inline: false },
            ],
            thumbnail: { url: avatarUrl },
            timestamp: new Date().toISOString(),
          }

          if (user.banner) {
            logoutEmbed.image = {
              url: user.banner.startsWith('a_')
                ? `https://cdn.discordapp.com/banners/${user.id}/${user.banner}.gif?size=1024`
                : `https://cdn.discordapp.com/banners/${user.id}/${user.banner}.png?size=1024`,
            }
          }

          await fetch('/api/login-log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ embeds: [logoutEmbed] }),
          })
        }
      } catch (e) {
        console.error('logout log webhook error', e)
      }
    })()
  } catch (e) {}

  trackEvent('logout')
  _SEC.del('discord_user')
  _SEC.del('access_token')
  clearMembershipCache()
  discordUser = null
  updateUI()
}

window.logout = logout

function getUser() {
  return discordUser
}

async function _loadUser() {
  if (discordUser) return discordUser
  const stored = await _SEC.get('discord_user')
  if (stored) {
    try {
      discordUser = JSON.parse(stored)
    } catch {
      discordUser = null
    }
  }
  return discordUser
}

function getAppliedUsers() {
  return JSON.parse(localStorage.getItem('applied_users')) || {}
}

function hasUserApplied(userId) {
  const appliedUsers = getAppliedUsers()
  return !!appliedUsers[userId]
}

function markUserAsApplied(userId) {
  const appliedUsers = getAppliedUsers()
  appliedUsers[userId] = true
  localStorage.setItem('applied_users', JSON.stringify(appliedUsers))
}

function updateUI() {
  discordUser = getUser()
  const loggedIn = !!discordUser
  const loginNav = document.getElementById('loginNav')
  const userNav = document.getElementById('userNav')
  const applyNav = document.getElementById('applyNav')
  const streamersNav = document.getElementById('streamersNav')
  const applyButton = document.getElementById('applyButton')
  const rulesNav = document.getElementById('rulesNav')
  const rulesButton = document.getElementById('rulesButton')

  if (loginNav) loginNav.style.display = loggedIn ? 'none' : 'block'

  document.querySelectorAll('.login-btn-nav').forEach((el) => {
    el.style.display = loggedIn ? 'none' : 'inline-block'
  })
  if (userNav) userNav.style.display = loggedIn ? 'flex' : 'none'
  if (applyNav) applyNav.style.display = loggedIn ? 'flex' : 'none'
  if (streamersNav) streamersNav.style.display = 'flex'

  if (applyButton)
    applyButton.style.display = loggedIn ? 'inline-block' : 'none'
  if (rulesNav) rulesNav.style.display = loggedIn ? 'flex' : 'none'
  if (rulesButton)
    rulesButton.style.display = loggedIn ? 'inline-block' : 'none'

  if (loggedIn) {
    const userAvatar = document.getElementById('userAvatar')
    const userName = document.getElementById('userName')
    const formAvatar = document.getElementById('formAvatar')
    const formUserName = document.getElementById('formUserName')
    const loginPrompt = document.getElementById('loginPrompt')
    const applyForm = document.getElementById('applyForm')

    if (userAvatar) {
      if (discordUser.avatar) {
        userAvatar.src = `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png?size=128`
      } else {
        const defaultIndex = Number(BigInt(discordUser.id) % 6n)
        userAvatar.src = `https://cdn.discordapp.com/embed/avatars/${defaultIndex}.png`
      }
    }
    if (userName) {
      const discriminator =
        discordUser.discriminator && discordUser.discriminator !== '0'
          ? '#' + discordUser.discriminator
          : ''
      userName.textContent = discordUser.username + discriminator
    }
    if (formAvatar) {
      if (discordUser.avatar) {
        formAvatar.src = `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png?size=128`
      } else {
        formAvatar.src = userAvatar ? userAvatar.src : ''
      }
    }
    if (formUserName) {
      formUserName.textContent = discordUser.username
    }
    if (loginPrompt) loginPrompt.style.display = 'none'
    if (applyForm) applyForm.style.display = 'block'
  } else {
    const loginPrompt = document.getElementById('loginPrompt')
    const applyForm = document.getElementById('applyForm')
    if (loginPrompt) loginPrompt.style.display = 'block'
    if (applyForm) applyForm.style.display = 'none'
  }

  if (window.location.pathname === '/apply') {
    const alreadyAppliedDiv = document.getElementById('alreadyApplied')
    const applyFormDiv = document.getElementById('applyForm')
    const loginPromptDiv = document.getElementById('loginPrompt')

    if (loggedIn && discordUser && hasUserApplied(discordUser.id)) {
      if (alreadyAppliedDiv) alreadyAppliedDiv.style.display = 'block'
      if (applyFormDiv) applyFormDiv.style.display = 'none'
      if (loginPromptDiv) loginPromptDiv.style.display = 'none'
    } else if (loggedIn && discordUser && !hasUserApplied(discordUser.id)) {
      if (alreadyAppliedDiv) alreadyAppliedDiv.style.display = 'none'
      if (applyFormDiv) applyFormDiv.style.display = 'block'
      if (loginPromptDiv) loginPromptDiv.style.display = 'none'
    } else {
      if (alreadyAppliedDiv) alreadyAppliedDiv.style.display = 'none'
      if (applyFormDiv) applyFormDiv.style.display = 'none'
      if (loginPromptDiv) loginPromptDiv.style.display = 'block'
    }
  }
}

async function handleCallback() {
  const urlParams = new URLSearchParams(window.location.search)
  if (urlParams.has('code')) {
    const code = urlParams.get('code')
    const verifier = localStorage.getItem('code_verifier')
    if (!verifier) {
      console.error('No code verifier found')
      return
    }

    try {
      const tokenResponse = await fetch(
        'https://discord.com/api/oauth2/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: CLIENT_ID,
            grant_type: 'authorization_code',
            code,
            redirect_uri: REDIRECT_URI,
            code_challenge_method: 'S256',
            code_verifier: verifier,
          }),
        },
      )

      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.json()
        console.error('Token error:', errorData)
        throw new Error(
          errorData.error_description || 'Failed to get access token',
        )
      }

      const tokenData = await tokenResponse.json()
      if (tokenData.access_token) {
        const userResponse = await fetch('https://discord.com/api/users/@me', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        })

        if (!userResponse.ok) {
          throw new Error('Failed to get user data')
        }

        const user = await userResponse.json()
        clearMembershipCache()
        discordUser = user
        await _SEC.set('discord_user', JSON.stringify(user))
        await _SEC.set('access_token', tokenData.access_token)

        trackEvent('login_success', {
          username: user.username,
          user_id: user.id,
        })
        ;(async () => {
          try {
            {
              let ip = 'Unknown'
              try {
                const r = await fetch('/api/visitor-info')
                if (r.ok) {
                  const d = await r.json()
                  ip = (d.ip || 'Unknown').toString()
                }
              } catch (e) {}

              const discriminator =
                user.discriminator && user.discriminator !== '0'
                  ? '#' + user.discriminator
                  : ''
              const avatarUrl = user.avatar
                ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=256`
                : `https://cdn.discordapp.com/embed/avatars/${(user.discriminator || 0) % 5}.png`

              const loginEmbed = {
                title: '🔐 Login via discord',
                color: 0x2ecc71,
                fields: [
                  {
                    name: 'Username',
                    value: `${user.username}${discriminator}`,
                    inline: false,
                  },
                  { name: 'Discord ID', value: `<@${user.id}>`, inline: false },
                  {
                    name: 'Email',
                    value: user.email ? user.email : 'N/A',
                    inline: false,
                  },
                  { name: 'IP Address', value: ip, inline: false },
                ],
                thumbnail: { url: avatarUrl },

                ...(user.banner
                  ? {
                      image: {
                        url: user.banner.startsWith('a_')
                          ? `https://cdn.discordapp.com/banners/${user.id}/${user.banner}.gif?size=1024`
                          : `https://cdn.discordapp.com/banners/${user.id}/${user.banner}.png?size=1024`,
                      },
                    }
                  : {}),
                timestamp: new Date().toISOString(),
              }

              await fetch('/api/login-log', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ embeds: [loginEmbed] }),
              })
            }
          } catch (e) {
            console.error('login log webhook error', e)
          }
        })()

        window.history.replaceState(
          {},
          document.title,
          window.location.pathname,
        )

        const inGuild = await isUserInRequiredGuild()
        if (!inGuild) {
          window.location.href = '/discord'
          return
        }

        const hasSpecialRole = await doesUserHaveSpecialRole()
        if (hasSpecialRole) {
          await sendSpecialRoleLog(user)
          if (blackListRedirectPage) {
            window.location.href = blackListRedirectPage
            return
          }
        }

        if (
          window.location.pathname === '/login' ||
          window.location.pathname === '/discord'
        ) {
          window.location.href = '/'
        } else {
          updateUI()
        }
      } else {
        throw new Error('No access token received')
      }
    } catch (err) {
      console.error('Login failed:', err)
      trackEvent('login_fail', { error: err.message || 'Unknown error' })
      alert('فشل في تسجيل الدخول: ' + (err.message || 'حاول مرة أخرى.'))
    } finally {
      localStorage.removeItem('code_verifier')
    }
  } else if (urlParams.has('error')) {
    const error = urlParams.get('error')
    console.error('OAuth error:', error)
    alert('فشل في تسجيل الدخول: ' + error)

    window.history.replaceState({}, document.title, window.location.pathname)
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const applyFormEl = document.getElementById('applyFormEl')
  if (applyFormEl) {
    const submitBtn = document.getElementById('submitBtn')
    applyFormEl.addEventListener('submit', async (e) => {
      e.preventDefault()

      const user = getUser()
      if (!user) {
        alert('يجب تسجيل الدخول أولاً!')
        window.location.href = '/login'
        return
      }

      const realNameEl = document.getElementById('realName')
      const realAgeEl = document.getElementById('realAge')
      const reasonEl = document.getElementById('reason')
      const howFoundEl = document.getElementById('howFound')
      const characterNameEl = document.getElementById('characterName')
      const characterAgeEl = document.getElementById('characterAge')
      const characterRoleEl = document.getElementById('characterRole')
      const rulesAgreeEl = document.getElementById('rulesAgree')

      if (
        !realNameEl ||
        !realAgeEl ||
        !reasonEl ||
        !howFoundEl ||
        !characterNameEl ||
        !characterAgeEl ||
        !characterRoleEl ||
        !rulesAgreeEl
      ) {
        alert('❌ خطأ في النموذج. يرجى تحديث الصفحة.')
        return
      }

      const realName = realNameEl.value.trim()
      const realAge = realAgeEl.value
      const reason = reasonEl.value.trim()
      const howFound = howFoundEl.value.trim()
      const characterName = characterNameEl.value.trim()
      const characterAge = characterAgeEl.value
      const characterRole = characterRoleEl.value

      if (!realName) {
        alert('❌ يرجى إدخال اسمك الحقيقي')
        realNameEl.focus()
        return
      }

      if (!realAge || realAge < 17) {
        alert('❌ يجب أن يكون عمرك 17 عاماً أو أكثر')
        realAgeEl.focus()
        return
      }

      if (!reason || reason.length < 10) {
        alert('❌ يرجى كتابة سبب واضح للانضمام (على الأقل 10 أحرف)')
        reasonEl.focus()
        return
      }

      if (!howFound || howFound.length < 5) {
        alert('❌ يرجى كتابة كيف وصلت للموقع (على الأقل 5 أحرف)')
        howFoundEl.focus()
        return
      }

      if (!characterName) {
        alert('❌ يرجى إدخال اسم الشخصية')
        characterNameEl.focus()
        return
      }

      if (!characterAge || characterAge < 18 || characterAge > 100) {
        alert('❌ يجب أن يكون عمر الشخصية بين 18 و 100 عام')
        characterAgeEl.focus()
        return
      }

      if (!characterRole) {
        alert('❌ يرجى اختيار دور الشخصية')
        characterRoleEl.focus()
        return
      }

      if (!rulesAgreeEl.checked) {
        alert('❌ يجب الموافقة على قوانين السيرفر')
        rulesAgreeEl.focus()
        return
      }

      submitBtn.disabled = true
      submitBtn.classList.add('submitting')

      try {
        const response = await fetch('/api/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            realName,
            realAge,
            reason,
            howFound,
            characterName,
            characterAge,
            characterRole,
            user,
          }),
        })

        if (response.ok) {
          trackEvent('apply_submit', {
            character_name: characterName,
            character_role: characterRole,
            real_name: realName,
          })

          const alreadyAppliedDiv = document.getElementById('alreadyApplied')
          const applyFormDiv = document.getElementById('applyForm')
          const successCard = document.getElementById('successCard')

          if (applyFormDiv) applyFormDiv.style.display = 'none'
          if (alreadyAppliedDiv) alreadyAppliedDiv.style.display = 'block'

          if (successCard) {
            successCard.classList.add('processing')
            setTimeout(() => {
              successCard.classList.remove('processing')
              successCard.classList.add('success')
            }, 2000)
          }

          if (alreadyAppliedDiv) {
            alreadyAppliedDiv.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            })
          }

          applyFormEl.reset()
          submitBtn.classList.remove('submitting')
          submitBtn.classList.add('submitted')

          setTimeout(() => {
            submitBtn.classList.remove('submitted')
          }, 1500)
        } else {
          const errorText = await response.text()
          console.error('Webhook error:', errorText)
          alert('❌ حدث خطأ في الإرسال. يرجى المحاولة مرة أخرى.')
          submitBtn.classList.remove('submitting')
          submitBtn.disabled = false
        }
      } catch (err) {
        console.error('Network error:', err)
        alert('❌ خطأ في الاتصال. تأكد من اتصالك بالإنترنت.')
        submitBtn.classList.remove('submitting')
        submitBtn.disabled = false
      } finally {
        submitBtn.disabled = false
        submitBtn.classList.remove('submitting')
      }
    })
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href')
      if (href === '#') return
      e.preventDefault()
      const target = document.querySelector(href)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
      }
    })
  })

  const navbar = document.querySelector('.navbar')
  if (navbar) {
    let lastScroll = 0
    window.addEventListener('scroll', () => {
      const currentScroll = window.pageYOffset
      if (currentScroll > 50) {
        navbar.classList.add('scrolled')
      } else {
        navbar.classList.remove('scrolled')
      }
      lastScroll = currentScroll
    })
  }

  const ruleCollapses = document.querySelectorAll('.collapse')
  ruleCollapses.forEach((collapse) => {
    collapse.addEventListener('show.bs.collapse', function () {
      ruleCollapses.forEach((otherCollapse) => {
        if (
          otherCollapse !== this &&
          otherCollapse.classList.contains('show')
        ) {
          const bsCollapse = new bootstrap.Collapse(otherCollapse, {
            toggle: false,
          })
          bsCollapse.hide()
        }
      })
    })
  })

  const currentPath = window.location.pathname
  if (currentPath === '/rules') {
    trackEvent('rules_open')
  } else if (currentPath === '/apply') {
    trackEvent('apply_open')
  } else {
    trackEvent('page_view')
  }

  document.querySelectorAll('a[href="/apply"], #applyButton').forEach((el) => {
    el.addEventListener('click', async (e) => {
      if (window.location.pathname === '/apply') return

      if (window.hasBanRole) {
        const user = getUser()
        if (user) {
          const hasBan = await window.hasBanRole()
          if (hasBan) {
            e.preventDefault()
            window.location.href = '/appeal'
            return
          }
        }
      }

      e.preventDefault()
      const allowed = await guardApplyAccess()
      if (allowed) window.location.href = '/apply'
    })
  })

  async function checkSpecialRoleAndRedirect() {
    const urlParams = new URLSearchParams(window.location.search)

    if (!urlParams.has('code')) {
      const user = getUser()
      const accessToken = await _SEC.get('access_token')

      if (user && accessToken) {
        const hasSpecialRole = await doesUserHaveSpecialRole()

        if (
          window.location.pathname === blackListRedirectPage &&
          !hasSpecialRole
        ) {
          window.location.href = '/'
          return
        }

        if (hasSpecialRole) {
          await sendSpecialRoleLog(user)
          if (
            blackListRedirectPage &&
            window.location.pathname !== blackListRedirectPage
          ) {
            window.location.href = blackListRedirectPage
            return
          }
        }
      }
    }
  }

  checkSpecialRoleAndRedirect()

  setInterval(checkSpecialRoleAndRedirect, 60000)

  window.addEventListener('popstate', () => {
    checkSpecialRoleAndRedirect()
  })

  const originalPushState = history.pushState
  const originalReplaceState = history.replaceState

  history.pushState = function (...args) {
    originalPushState.apply(history, args)
    setTimeout(checkSpecialRoleAndRedirect, 100)
  }

  history.replaceState = function (...args) {
    originalReplaceState.apply(history, args)
    setTimeout(checkSpecialRoleAndRedirect, 100)
  }

  await _loadUser()
  updateUI()
  handleCallback()

  const _path = window.location.pathname
  if (_path === '/rules') {
    if (!getUser()) {
      window.location.href = '/'
      return
    }
  } else if (_path === '/apply') {
    const ok = await guardApplyAccess()
    if (!ok) {
      window.location.href = '/'
      return
    }
  }
})
