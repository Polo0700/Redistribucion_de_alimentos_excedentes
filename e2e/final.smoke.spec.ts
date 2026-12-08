import { expect, test, type Page } from '@playwright/test'

const DEMO = { correo: 'demo@redistribucion.test', password: '12345678' }

async function loginDemo(page: Page) {
  await page.goto('/login')
  await page.fill('input[name="correo"]', DEMO.correo)
  await page.fill('input[name="password"]', DEMO.password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/perfil$/)
}

test('el catalogo carga sin errores de consola', async ({ page }) => {
  const errores: string[] = []
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text())
  })

  await page.goto('/catalogo')
  await expect(
    page.getByRole('heading', { name: 'Catálogo público' }),
  ).toBeVisible()

  expect(errores).toEqual([])
})

test('el menu movil abre y muestra las secciones privadas', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await loginDemo(page)

  await page.getByRole('button', { name: 'Abrir menú' }).click()

  const menu = page.locator('#menu-movil')
  await expect(menu.getByRole('link', { name: 'Donar' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Historial' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Mis pedidos' })).toBeVisible()
})

test('donar muestra los montos sugeridos y el monto libre', async ({ page }) => {
  await loginDemo(page)
  await page.goto('/donar')

  await expect(page.getByRole('button', { name: '$50' })).toBeVisible()
  await expect(page.getByRole('button', { name: '$100' })).toBeVisible()
  await expect(page.getByRole('button', { name: '$200' })).toBeVisible()
  await expect(page.locator('#monto_libre')).toBeVisible()
})

test('pagar pedido muestra el apoyo y el boton de Stripe', async ({ page }) => {
  await loginDemo(page)
  await page.goto('/pago')

  await expect(page.getByText('Apóyanos y confirma tu pedido')).toBeVisible()
  await expect(page.getByRole('button', { name: '$50' })).toBeVisible()
  await expect(page.getByRole('button', { name: '$100' })).toBeVisible()
  await expect(page.getByRole('button', { name: '$200' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Apóyanos y confirma' })).toBeVisible()
  await expect(page.getByText(/confirmar sin apoyo/i)).toBeVisible()
})

test('donar/resultado sin session_id muestra un error claro', async ({ page }) => {
  await loginDemo(page)
  await page.goto('/donar/resultado')

  await expect(
    page.getByText('No encontramos la sesión de pago.'),
  ).toBeVisible()
})
