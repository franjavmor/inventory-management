<template>
  <div
    class="app app-shell"
    :class="{ 'sidebar-open': sidebarOpen, 'sidebar-collapsed': isCollapsed }"
  >
    <aside id="app-sidebar" class="sidebar">
      <div class="sidebar-brand">
        <div class="brand-text">
          <h1 class="brand-name">{{ t('nav.companyName') }}</h1>
          <span class="brand-subtitle">{{ t('nav.subtitle') }}</span>
        </div>
        <button
          class="collapse-toggle"
          type="button"
          :aria-label="isCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')"
          :title="isCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')"
          aria-controls="app-sidebar"
          :aria-expanded="isCollapsed ? 'false' : 'true'"
          @click="toggleCollapsed"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path :d="isCollapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'" />
          </svg>
        </button>
      </div>

      <nav class="sidebar-nav" aria-label="Main navigation">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :title="isCollapsed ? (item.labelKey ? t(item.labelKey) : item.label) : null"
        >
          <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path v-for="d in item.paths" :key="d" :d="d" />
          </svg>
          <span class="nav-label">{{ item.labelKey ? t(item.labelKey) : item.label }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <ThemeToggle />
        <LanguageSwitcher />
        <ProfileMenu
          @show-profile-details="showProfileDetails = true"
          @show-tasks="showTasks = true"
        />
      </div>
    </aside>

    <div class="content">
      <!-- Mobile-only top bar holding the drawer toggle; hidden on desktop via CSS -->
      <header class="mobile-header">
        <button
          ref="menuButton"
          class="menu-button"
          type="button"
          aria-label="Open navigation"
          aria-controls="app-sidebar"
          :aria-expanded="sidebarOpen ? 'true' : 'false'"
          @click="sidebarOpen = true"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <span class="mobile-title">{{ t('nav.companyName') }}</span>
      </header>
      <FilterBar />
      <main class="main-content">
        <router-view />
      </main>
    </div>

    <div class="sidebar-backdrop" @click="closeSidebar"></div>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, onMounted, onBeforeUnmount, computed, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'
import ThemeToggle from './components/ThemeToggle.vue'

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher,
    ThemeToggle
  },
  setup() {
    const { currentUser } = useAuth()
    const { t } = useI18n()
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])

    // Sidebar navigation (stroke icon paths on a 24x24 viewBox).
    // Labels are i18n keys resolved in the template via t().
    const navItems = [
      { to: '/', labelKey: 'nav.overview', paths: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'] },
      { to: '/inventory', labelKey: 'nav.inventory', paths: ['M21 8l-9-5-9 5 9 5 9-5z', 'M3 8v8l9 5 9-5V8', 'M12 13v8'] },
      { to: '/orders', labelKey: 'nav.orders', paths: ['M8 6h13M8 12h13M8 18h13', 'M3 6h.01M3 12h.01M3 18h.01'] },
      { to: '/spending', labelKey: 'nav.finance', paths: ['M3 7h18v12H3z', 'M3 7l2-3h14l2 3', 'M16 13h2'] },
      { to: '/demand', labelKey: 'nav.demandForecast', paths: ['M3 17l6-6 4 4 8-8', 'M15 7h6v6'] },
      { to: '/backlog', labelKey: 'nav.backlog', paths: ['M12 8v5l3 2', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'] },
      { to: '/reports', labelKey: 'nav.reports', paths: ['M7 3h8l4 4v14H7z', 'M15 3v4h4', 'M10 12h6M10 16h6'] }
    ]

    // Mobile drawer state
    const route = useRoute()
    const sidebarOpen = ref(false)
    const menuButton = ref(null)

    const closeSidebar = () => {
      if (!sidebarOpen.value) return
      sidebarOpen.value = false
      // Return focus to the toggle so keyboard users keep their place
      nextTick(() => menuButton.value && menuButton.value.focus())
    }

    const onKeydown = (e) => {
      if (e.key === 'Escape') closeSidebar()
    }

    // Close drawer after navigating (no focus return needed; page changed)
    watch(() => route.path, () => { sidebarOpen.value = false })

    // Collapsible sidebar. Breakpoints are coupled to the CSS media queries:
    // phone (<600px) = drawer, tablet (<1100px) = rail by default.
    const STORAGE_KEY = 'sidebar-collapsed'
    const readStoredPref = () => {
      try {
        const v = localStorage.getItem(STORAGE_KEY)
        return v === 'true' ? true : v === 'false' ? false : null
      } catch (e) {
        return null // storage unavailable (private mode, blocked)
      }
    }
    // Read synchronously so the first paint already has the right width (no flash)
    const storedPref = ref(readStoredPref())

    const phoneMql = window.matchMedia('(max-width: 599px)')
    const tabletMql = window.matchMedia('(max-width: 1099px)')
    const isPhone = ref(phoneMql.matches)
    const isTablet = ref(tabletMql.matches)
    const onPhoneChange = (e) => { isPhone.value = e.matches }
    const onTabletChange = (e) => { isTablet.value = e.matches }
    phoneMql.addEventListener('change', onPhoneChange)
    tabletMql.addEventListener('change', onTabletChange)

    // An explicit user choice wins at every non-phone width; the width-based
    // default (rail on tablet, expanded on desktop) only applies with no choice.
    const isCollapsed = computed(() => {
      if (isPhone.value) return false // drawer mode ignores collapse
      return storedPref.value ?? isTablet.value
    })

    const toggleCollapsed = () => {
      const next = !isCollapsed.value
      storedPref.value = next
      try {
        localStorage.setItem(STORAGE_KEY, String(next))
      } catch (e) {
        // ignore: preference just lasts for this session
      }
    }

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value]
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    const addTask = async (taskData) => {
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
      } catch (err) {
        console.error('Failed to add task:', err)
      }
    }

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some(t => t.id === taskId)

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex(t => t.id === taskId)
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1)
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter(t => t.id !== taskId)
        }
      } catch (err) {
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find(t => t.id === taskId)

        if (mockTask) {
          // Toggle mock task status
          mockTask.status = mockTask.status === 'pending' ? 'completed' : 'pending'
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex(t => t.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        console.error('Failed to toggle task:', err)
      }
    }

    onMounted(() => {
      loadTasks()
      document.addEventListener('keydown', onKeydown)
    })
    onBeforeUnmount(() => {
      document.removeEventListener('keydown', onKeydown)
      phoneMql.removeEventListener('change', onPhoneChange)
      tabletMql.removeEventListener('change', onTabletChange)
    })

    return {
      t,
      navItems,
      sidebarOpen,
      menuButton,
      closeSidebar,
      isPhone,
      isCollapsed,
      toggleCollapsed,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask
    }
  }
}
</script>

<style>
:root {
  /* Colors (all already present in the app) */
  --color-bg: #f6f7fb;
  --color-surface: #ffffff;
  --color-border: #e6e8f2;
  --color-border-strong: #cbd5e1;
  --color-text: #0b1020;
  --color-text-muted: #64748b;
  --color-text-subtle: #94a3b8;
  --color-accent: #5b5bf0;
  --color-accent-soft: #eef0ff;
  --color-accent-2: #a855f7; /* gradient partner for accent */
  --color-success: #10b981;
  --color-warning: #f59e0b;
  --color-danger: #f43f5e;

  /* Extra surfaces/text shades (values match the original hardcoded colors) */
  --color-surface-sunken: #f1f5f9;
  --color-text-body: #334155;
  --color-text-secondary: #475569;

  /* Status tints: *-soft = badge background, *-on-soft = text on it,
     *-tint = pale panel background, *-border = panel outline, *-fg = text on surface */
  --color-success-soft: #d1fae5; --color-success-on-soft: #065f46; --color-success-tint: #f0fdf4;
  --color-success-border: #a7f3d0; --color-success-border-strong: #86efac; --color-success-fg: #059669; --color-positive-fg: #16a34a;
  --color-warning-soft: #fed7aa; --color-warning-on-soft: #92400e; --color-warning-tint: #fffbeb;
  --color-warning-border: #fed7aa; --color-warning-border-strong: #fcd34d; --color-warning-fg: #ea580c;
  --color-danger-soft: #fecaca; --color-danger-softer: #fee2e2; --color-danger-on-soft: #991b1b; --color-danger-tint: #fef2f2;
  --color-danger-border: #fecaca; --color-danger-fg: #e11d48;
  --color-info-soft: #e0e7ff; --color-info-on-soft: #3730a3; --color-info-border: #c7d2fe; --color-info-border-strong: #a5b4fc;
  --color-indigo-soft: #e0e7ff; --color-indigo-on-soft: #3730a3;
  --color-purple-tint: #f5f3ff; --color-purple-border: #c4b5fd;

  /* Spacing (4px base) */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;  --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px;  --space-10: 40px;

  /* Radius and elevation */
  --radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px;
  --shadow-sm: 0 1px 2px rgba(11, 16, 32, 0.06);
  --shadow-md: 0 4px 12px rgba(11, 16, 32, 0.08);
  --shadow-lg: 0 12px 32px rgba(11, 16, 32, 0.14);

  /* Typography */
  --text-xs: 12px; --text-sm: 13px; --text-base: 14px;
  --text-lg: 16px; --text-xl: 20px; --text-2xl: 24px;
  --weight-regular: 400; --weight-medium: 500; --weight-semibold: 600;

  /* Layout */
  --sidebar-width: 240px;
  --header-height: 56px; /* mobile header; FilterBar sticks below it on mobile */
  --content-max-width: 1440px;
  --transition-fast: 120ms ease;
}

/* Dark theme: overrides tokens only. Set via document.documentElement.dataset.theme
   (see composables/useTheme.js). Pale light tints are swapped for deep, low-chroma
   tints and the paired *-on-soft text for light shades to keep contrast. */
:root[data-theme="dark"] {
  color-scheme: dark;
  --color-bg: #0b1020;
  --color-surface: #141a30;
  --color-border: #262e4d;
  --color-border-strong: #475569;
  --color-text: #e2e8f0;
  --color-text-muted: #94a3b8;
  --color-text-subtle: #64748b;
  --color-accent: #818cf8;
  --color-accent-soft: rgba(129, 140, 248, 0.18);
  --color-success: #34d399;
  --color-warning: #fbbf24;
  --color-danger: #fb7185;

  --color-surface-sunken: #273449;
  --color-text-body: #cbd5e1;
  --color-text-secondary: #94a3b8;

  --color-success-soft: rgba(16, 185, 129, 0.2); --color-success-on-soft: #6ee7b7; --color-success-tint: rgba(16, 185, 129, 0.1);
  --color-success-border: #065f46; --color-success-border-strong: #047857; --color-success-fg: #34d399; --color-positive-fg: #4ade80;
  --color-warning-soft: rgba(245, 158, 11, 0.2); --color-warning-on-soft: #fcd34d; --color-warning-tint: rgba(245, 158, 11, 0.1);
  --color-warning-border: #78350f; --color-warning-border-strong: #92400e; --color-warning-fg: #fb923c;
  --color-danger-soft: rgba(239, 68, 68, 0.22); --color-danger-softer: rgba(239, 68, 68, 0.18); --color-danger-on-soft: #fca5a5; --color-danger-tint: rgba(239, 68, 68, 0.1);
  --color-danger-border: #7f1d1d; --color-danger-fg: #f87171;
  --color-info-soft: rgba(99, 102, 241, 0.22); --color-info-on-soft: #a5b4fc; --color-info-border: #3730a3; --color-info-border-strong: #4f46e5;
  --color-indigo-soft: rgba(99, 102, 241, 0.22); --color-indigo-on-soft: #a5b4fc;
  --color-purple-tint: rgba(139, 92, 246, 0.1); --color-purple-border: #5b21b6;

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.45);
  --shadow-lg: 0 12px 32px rgba(0, 0, 0, 0.6);
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  background: var(--color-bg);
  color: var(--color-text-body);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* ---- App shell: sidebar + content column ---- */
.app-shell {
  display: grid;
  /* minmax(0, 1fr) lets wide tables shrink instead of stretching the page */
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  min-height: 100vh;
  background: var(--color-bg);
}

.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  flex-direction: column;
  padding: var(--space-4);
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
  /* Above the sticky FilterBar (z 90) so footer dropdowns are never covered */
  z-index: 110;
}

.sidebar-brand {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
}

.brand-name {
  font-size: var(--text-xl);
  font-weight: 700;
  /* Gradient text for a more distinctive brand mark */
  background: linear-gradient(135deg, #5b5bf0, #a855f7);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  letter-spacing: -0.025em;
}

.brand-subtitle {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin-top: var(--space-6);
  flex: 1;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  text-decoration: none;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.nav-item:hover {
  background: var(--color-surface-sunken);
  color: var(--color-text);
}

/* exact-active so '/' (Overview) is not highlighted on every route */
.nav-item.router-link-exact-active {
  /* Vivid gradient pill for the active route */
  background: linear-gradient(135deg, #5b5bf0 0%, #a855f7 100%);
  color: #ffffff;
  font-weight: var(--weight-semibold);
  box-shadow: 0 4px 12px rgba(91, 91, 240, 0.35);
}

.nav-item:focus-visible,
.menu-button:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.nav-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.sidebar-footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.content {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.mobile-header,
.menu-button,
.sidebar-backdrop {
  display: none;
}

.main-content {
  flex: 1;
  max-width: var(--content-max-width);
  width: 100%;
  padding: var(--space-6);
}

/* ---- Drawer layout below 600px ----
   Coupled with: isPhone matchMedia in App.vue setup() and FilterBar.vue's sticky offset. */
@media (max-width: 599px) {
  .app-shell {
    grid-template-columns: minmax(0, 1fr);
  }

  /* Sidebar becomes an off-canvas drawer above the content and backdrop */
  .sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    width: var(--sidebar-width);
    /* The base rule sets height: 100vh, which is taller than the visible area on
       mobile browsers while the toolbar shows and would cut off the footer
       controls. The top/bottom insets above already pin the drawer, so let them size it. */
    height: auto;
    z-index: 200;
    transform: translateX(-100%);
    /* visibility removes the closed drawer from the tab order and the
       accessibility tree; its transition is delayed so the slide-out stays visible */
    visibility: hidden;
    transition: transform 200ms ease, visibility 0s linear 200ms;
    box-shadow: var(--shadow-lg);
  }

  .sidebar-open .sidebar {
    transform: translateX(0);
    visibility: visible;
    transition: transform 200ms ease, visibility 0s;
  }

  .sidebar-open .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(11, 16, 32, 0.4);
    z-index: 150;
  }

  /* Sticky at top: 0 with a fixed height; FilterBar sticks at this height */
  .mobile-header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: var(--header-height);
    padding: 0 var(--space-4);
    background: var(--color-surface);
    border-bottom: 1px solid var(--color-border);
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .menu-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    background: none;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    color: var(--color-text);
    cursor: pointer;
  }

  .menu-button svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
  }

  .mobile-title {
    font-size: var(--text-lg);
    font-weight: var(--weight-semibold);
    color: var(--color-text);
  }

  .main-content {
    padding: var(--space-4);
  }

  /* Extra .sidebar-brand qualifier: the base .collapse-toggle rule below sets
     display: inline-flex and appears later in the file, so with equal
     specificity it would override this and show the toggle inside the drawer. */
  .sidebar-brand .collapse-toggle {
    display: none;
  }
}

/* ---- Collapse toggle (hidden on phones in the media query above) ---- */
.sidebar-brand {
  position: relative;
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.collapse-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  background: none;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.collapse-toggle:hover {
  background: var(--color-surface-sunken);
  color: var(--color-text);
}

.collapse-toggle:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.collapse-toggle svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* ---- Collapsed (icons-only rail) ----
   Only applies >= 600px: the class is never set on phones (isCollapsed is false there).
   --sidebar-width is overridden on .app-shell so both the grid column and the
   sidebar's width (which reads the variable) follow. */
.app-shell {
  transition: grid-template-columns 200ms ease;
}

.app-shell.sidebar-collapsed {
  --sidebar-width: 64px;
}

.sidebar-collapsed .sidebar {
  /* Tighter padding so 40px controls fit and center in the 64px rail */
  padding: var(--space-4) var(--space-3);
}

.sidebar-brand {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.sidebar-collapsed .sidebar-brand {
  justify-content: center;
  padding: var(--space-1) 0;
}

.sidebar-collapsed .brand-text {
  display: none;
}

/* Rail mode: do not clip focus rings or hover states */
.sidebar-collapsed .sidebar-nav {
  overflow: visible;
}

.sidebar-collapsed .nav-item {
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  margin: 0 auto;
}

/* Visually hidden but still in the accessibility tree (not display:none) */
.sidebar-collapsed .nav-label {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

.sidebar-collapsed .sidebar-footer {
  align-items: center;
}

/* Footer controls: component styles are scoped (specificity 0,2,0 with the
   data attribute), so these use an extra ancestor class plus the component's
   own class to win without !important. */
.sidebar-collapsed .sidebar-footer .theme-toggle,
.sidebar-collapsed .sidebar-footer .language-switcher,
.sidebar-collapsed .sidebar-footer .profile-menu {
  width: 40px;
}

.sidebar-collapsed .sidebar-footer .theme-toggle,
.sidebar-collapsed .sidebar-footer .language-button,
.sidebar-collapsed .sidebar-footer .profile-button {
  width: 40px;
  height: 40px;
  padding: 0;
  justify-content: center;
  gap: 0;
}

.sidebar-collapsed .theme-toggle .theme-label,
.sidebar-collapsed .language-label,
.sidebar-collapsed .profile-name,
.sidebar-collapsed .profile-button .chevron,
.sidebar-collapsed .language-button .chevron {
  display: none;
}

/* Dropdowns open to the right of the rail instead of above the 40px trigger.
   Selector specificity (ancestor + two classes) beats the scoped rules. */
.sidebar-collapsed .language-switcher .dropdown-menu,
.sidebar-collapsed .profile-menu .dropdown-menu {
  left: calc(100% + var(--space-2));
  right: auto;
  top: auto;
  bottom: 0;
  min-width: 220px;
}

@media (prefers-reduced-motion: reduce) {
  /* .sidebar-open .sidebar is listed explicitly: its higher specificity
     would otherwise keep the drawer's slide transition alive. */
  .sidebar,
  .sidebar-open .sidebar,
  .app-shell {
    transition: none;
  }
}

.page-header {
  margin-bottom: var(--space-6);
}

.page-header h2 {
  font-size: 1.875rem;
  font-weight: 700;
  color: var(--color-text);
  margin-bottom: 0.375rem;
  letter-spacing: -0.025em;
}

.page-header p {
  color: var(--color-text-muted);
  font-size: 0.938rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.25rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background: var(--color-surface);
  padding: var(--space-5);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-sm);
  transition: all 0.2s ease;
}

.stat-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
}

.stat-label {
  color: var(--color-text-muted);
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 0.625rem;
}

.stat-value {
  font-size: 2.25rem;
  font-weight: 700;
  color: var(--color-text);
  letter-spacing: -0.025em;
}

.stat-card.warning .stat-value {
  color: var(--color-warning-fg);
}

.stat-card.success .stat-value {
  color: var(--color-success-fg);
}

.stat-card.danger .stat-value {
  color: var(--color-danger-fg);
}

.stat-card.info .stat-value {
  color: var(--color-accent);
}

.card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-sm);
  margin-bottom: 1.25rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.875rem;
  border-bottom: 1px solid var(--color-border);
}

.card-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--color-text);
  letter-spacing: -0.025em;
}

.table-container {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

thead {
  background: var(--color-bg);
  border-top: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
}

th {
  text-align: left;
  padding: 0.5rem 0.75rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

td {
  padding: 0.5rem 0.75rem;
  border-top: 1px solid var(--color-surface-sunken);
  color: var(--color-text-body);
  font-size: 0.875rem;
}

tbody tr {
  transition: background-color 0.15s ease;
}

tbody tr:hover {
  background: var(--color-bg);
}

.badge {
  display: inline-block;
  padding: 0.313rem 0.75rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.badge.success {
  background: var(--color-success-soft);
  color: var(--color-success-on-soft);
}

.badge.warning {
  background: var(--color-warning-soft);
  color: var(--color-warning-on-soft);
}

.badge.danger {
  background: var(--color-danger-soft);
  color: var(--color-danger-on-soft);
}

.badge.info {
  background: var(--color-info-soft);
  color: var(--color-info-on-soft);
}

.badge.increasing {
  background: var(--color-success-soft);
  color: var(--color-success-on-soft);
}

.badge.decreasing {
  background: var(--color-danger-soft);
  color: var(--color-danger-on-soft);
}

.badge.stable {
  background: var(--color-indigo-soft);
  color: var(--color-indigo-on-soft);
}

.badge.high {
  background: var(--color-danger-soft);
  color: var(--color-danger-on-soft);
}

.badge.medium {
  background: var(--color-warning-soft);
  color: var(--color-warning-on-soft);
}

.badge.low {
  background: var(--color-info-soft);
  color: var(--color-info-on-soft);
}

.loading {
  text-align: center;
  padding: 3rem;
  color: var(--color-text-muted);
  font-size: 0.938rem;
}

.error {
  background: var(--color-danger-tint);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger-on-soft);
  padding: 1rem;
  border-radius: 8px;
  margin: 1rem 0;
  font-size: 0.938rem;
}
</style>
