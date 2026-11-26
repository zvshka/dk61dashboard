<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'

useSeoMeta({ title: 'Дашборд' })

/**
 * Описываем форму данных один раз — дальше TypeScript подсказывает поля
 * и ругается, если в объекте опечатка или не хватает свойства.
 */
interface Stat {
  label: string
  value: string
  icon: string
  diff: number
  hint: string
}

type OrderStatus = 'paid' | 'pending' | 'cancelled'

interface Order {
  id: number
  client: string
  amount: number
  status: OrderStatus
  date: string
}

// Обычный массив: он не меняется, поэтому реактивность ему не нужна.
const stats: Stat[] = [
  { label: 'Выручка', value: '842 500 ₽', icon: 'i-lucide-wallet', diff: 12, hint: 'к прошлому месяцу' },
  { label: 'Заказы', value: '1 284', icon: 'i-lucide-shopping-cart', diff: 8, hint: 'к прошлому месяцу' },
  { label: 'Новые клиенты', value: '96', icon: 'i-lucide-user-plus', diff: -3, hint: 'к прошлому месяцу' },
  { label: 'Конверсия', value: '4,7%', icon: 'i-lucide-target', diff: 5, hint: 'к прошлому месяцу' }
]

const orders: Order[] = [
  { id: 1042, client: 'ООО «Ромашка»', amount: 128000, status: 'paid', date: '24.11.2026' },
  { id: 1041, client: 'ИП Соколов', amount: 45500, status: 'pending', date: '24.11.2026' },
  { id: 1040, client: 'ООО «Вектор»', amount: 312000, status: 'paid', date: '23.11.2026' },
  { id: 1039, client: 'АО «Северный лес»', amount: 98700, status: 'cancelled', date: '23.11.2026' },
  { id: 1038, client: 'ООО «Пирамида»', amount: 156000, status: 'paid', date: '22.11.2026' },
  { id: 1037, client: 'ИП Ковалёва', amount: 23400, status: 'pending', date: '22.11.2026' }
]

/**
 * ref — «реактивная коробка»: значение лежит в .value,
 * а Vue перерисовывает шаблон, когда оно меняется.
 * В шаблоне .value писать не нужно — Vue разворачивает его сам.
 */
const search = ref('')

// null, а не new Date(): время на сервере и в браузере разное,
// и при первом рендере Vue сравнил бы их и пожаловался на несовпадение.
const lastUpdated = ref<Date | null>(null)

// computed — производное значение: пересчитывается только когда меняется search.
const filteredOrders = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) {
    return orders
  }

  return orders.filter(order =>
    order.client.toLowerCase().includes(query) || String(order.id).includes(query)
  )
})

const updatedLabel = computed(() =>
  lastUpdated.value ? lastUpdated.value.toLocaleTimeString('ru-RU') : null
)

// computed может зависеть от других computed — Vue сам выстроит порядок пересчёта.
const summary = computed(() => {
  const base = `Найдено ${filteredOrders.value.length} из ${orders.length}`
  return updatedLabel.value ? `${base} • обновлено в ${updatedLabel.value}` : base
})

const statusMeta: Record<OrderStatus, { label: string, color: 'success' | 'warning' | 'error' }> = {
  paid: { label: 'Оплачен', color: 'success' },
  pending: { label: 'Ожидает', color: 'warning' },
  cancelled: { label: 'Отменён', color: 'error' }
}

const moneyFormat = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0
})

function formatMoney(value: number) {
  return moneyFormat.format(value)
}

/**
 * Колонки таблицы: accessorKey — какое поле объекта показать в ячейке.
 * Вместо готовой колонки сумму и статус рисуем через слоты в шаблоне.
 */
const columns: TableColumn<Order>[] = [
  { accessorKey: 'id', header: '№' },
  { accessorKey: 'client', header: 'Клиент' },
  { accessorKey: 'amount', header: 'Сумма' },
  { accessorKey: 'status', header: 'Статус' },
  { accessorKey: 'date', header: 'Дата' }
]
</script>

<template>
  <div>
    <UContainer>
      <UPageHeader
        title="Дашборд"
        description="Ключевые показатели и последние заказы. Данные пока демонстрационные — их легко заменить на реальные."
      >
        <template #links>
          <UButton
            label="Обновить"
            icon="i-lucide-refresh-cw"
            variant="subtle"
            @click="lastUpdated = new Date()"
          />
          <UButton
            to="/"
            label="На главную"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
          />
        </template>
      </UPageHeader>
    </UContainer>

    <UContainer class="py-8 space-y-8">
      <!-- v-for рисует карточку для каждого элемента массива, :key помогает Vue их различать -->
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          v-for="stat in stats"
          :key="stat.label"
          :label="stat.label"
          :value="stat.value"
          :icon="stat.icon"
          :diff="stat.diff"
          :hint="stat.hint"
        />
      </div>

      <UCard :ui="{ body: 'p-0 sm:p-0' }">
        <template #header>
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="font-semibold text-highlighted">
                Последние заказы
              </h2>
              <p class="text-sm text-muted">
                {{ summary }}
              </p>
            </div>

            <UInput
              v-model="search"
              placeholder="Поиск по клиенту или №"
              icon="i-lucide-search"
              class="sm:w-72"
            />
          </div>
        </template>

        <UTable
          v-if="filteredOrders.length"
          :data="filteredOrders"
          :columns="columns"
        >
          <template #amount-cell="{ row }">
            <span class="tabular-nums">{{ formatMoney(row.original.amount) }}</span>
          </template>

          <template #status-cell="{ row }">
            <UBadge
              :color="statusMeta[row.original.status].color"
              variant="subtle"
              size="sm"
            >
              {{ statusMeta[row.original.status].label }}
            </UBadge>
          </template>
        </UTable>

        <p
          v-else
          class="p-6 text-sm text-muted"
        >
          По запросу «{{ search }}» ничего не найдено.
        </p>
      </UCard>
    </UContainer>
  </div>
</template>
