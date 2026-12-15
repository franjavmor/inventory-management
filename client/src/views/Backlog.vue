<template>
  <div class="backlog">
    <div class="page-header">
      <h2>{{ t('backlog.title') }}</h2>
      <p>{{ t('backlog.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('backlog.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div class="stats-grid">
        <div class="stat-card danger">
          <div class="stat-label">{{ t('backlog.stats.high') }}</div>
          <div class="stat-value">{{ priorityCounts.high }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-label">{{ t('backlog.stats.medium') }}</div>
          <div class="stat-value">{{ priorityCounts.medium }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">{{ t('backlog.stats.low') }}</div>
          <div class="stat-value">{{ priorityCounts.low }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('backlog.stats.total') }}</div>
          <div class="stat-value">{{ backlogRows.length }}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('backlog.itemsTitle') }}</h3>
        </div>
        <div v-if="backlogRows.length === 0" class="backlog-empty" role="status" aria-live="polite">
          <p>{{ t('backlog.empty') }}</p>
        </div>
        <div v-else class="table-container">
          <table>
            <thead>
              <tr>
                <th>{{ t('backlog.table.orderId') }}</th>
                <th>{{ t('backlog.table.sku') }}</th>
                <th>{{ t('backlog.table.itemName') }}</th>
                <th class="num">{{ t('backlog.table.quantityNeeded') }}</th>
                <th class="num">{{ t('backlog.table.quantityAvailable') }}</th>
                <th class="num">{{ t('backlog.table.shortage') }}</th>
                <th class="num">{{ t('backlog.table.daysDelayed') }}</th>
                <th>{{ t('backlog.table.priority') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in backlogRows" :key="item.id">
                <td><strong>{{ item.order_id }}</strong></td>
                <td><strong>{{ item.item_sku }}</strong></td>
                <td>{{ translateProductName(item.item_name) }}</td>
                <td class="num">{{ item.quantity_needed }}</td>
                <td class="num">{{ item.quantity_available }}</td>
                <td class="num">
                  <span class="badge danger">
                    {{ t('backlog.unitsShort', { count: item.shortage }) }}
                  </span>
                </td>
                <td class="num">
                  <span :class="item.days_delayed > 7 ? 'delay-severe' : 'delay-moderate'">
                    {{ t('backlog.daysCount', { count: item.days_delayed }) }}
                  </span>
                </td>
                <td>
                  <span :class="['badge', item.priority]">
                    {{ t(`priority.${item.priority}`) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, watch, computed } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'

export default {
  name: 'Backlog',
  setup() {
    const { t, translateProductName } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const allBacklogItems = ref([])
    const inventoryItems = ref([])

    // Use shared filters
    const { selectedLocation, selectedCategory, getCurrentFilters } = useFilters()

    // SKUs of inventory matching the current warehouse/category filters (built once per data change)
    const validSkus = computed(() => new Set(inventoryItems.value.map(item => item.sku)))

    // Backlog has no month/status dimension, so only warehouse (selectedLocation) and
    // category apply. With both set to 'all' nothing is filtered, so every backlog item
    // is shown (even one whose SKU is absent from inventory). Otherwise an item is kept
    // only if its SKU is in the filtered inventory; an empty inventory result therefore
    // yields zero items (empty Set), never the full list.
    const backlogItems = computed(() => {
      if (selectedLocation.value === 'all' && selectedCategory.value === 'all') {
        return allBacklogItems.value
      }
      return allBacklogItems.value.filter(b => validSkus.value.has(b.item_sku))
    })

    // Rows with shortage computed once; clamped so over-stocked data never shows negative units
    const backlogRows = computed(() =>
      backlogItems.value.map(item => ({
        ...item,
        shortage: Math.max(0, item.quantity_needed - item.quantity_available)
      }))
    )

    // Single pass instead of three filter calls per render
    const priorityCounts = computed(() => {
      const counts = { high: 0, medium: 0, low: 0 }
      for (const item of backlogItems.value) {
        if (item.priority in counts) counts[item.priority]++
      }
      return counts
    })

    // Incremented per request; only the latest request may write state or clear loading,
    // so slow responses from an older filter selection are ignored.
    let requestId = 0

    const loadBacklog = async () => {
      const currentRequest = ++requestId
      loading.value = true
      error.value = null // clear a previous failure so a retry can recover
      try {
        const filters = getCurrentFilters()

        const [backlogData, inventoryData] = await Promise.all([
          api.getBacklog(),
          api.getInventory({
            warehouse: filters.warehouse,
            category: filters.category
          })
        ])
        if (currentRequest !== requestId) return
        allBacklogItems.value = backlogData
        inventoryItems.value = inventoryData
      } catch (err) {
        if (currentRequest !== requestId) return
        error.value = t('backlog.loadError', { message: err.message })
      } finally {
        // Stale requests must not flip loading off while a newer one is in flight
        if (currentRequest === requestId) loading.value = false
      }
    }

    // Only warehouse and category are watched: backlog has no period/status filters
    watch([selectedLocation, selectedCategory], () => {
      loadBacklog()
    })

    onMounted(loadBacklog)

    return {
      t,
      translateProductName,
      loading,
      error,
      backlogRows,
      priorityCounts
    }
  }
}
</script>

<style scoped>
/* Replaces former inline styles on the empty state (same look, tokenized) */
.backlog-empty {
  padding: var(--space-10);
  text-align: center;
}

.backlog-empty p {
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  color: var(--color-success);
}

/* Days delayed severity (replaces inline hex colors; uses design tokens) */
.delay-severe {
  color: var(--color-danger);
}

.delay-moderate {
  color: var(--color-warning);
}

/* Numeric columns: right-aligned with tabular numerals (class only; data untouched) */
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
