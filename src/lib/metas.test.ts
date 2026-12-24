import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avaliar, mesesAte, ritmoMensal } from './metas.ts'

const HOJE = '2026-10-01'

test('meses até o prazo', () => {
  assert.equal(mesesAte('2027-10-15', HOJE), 12)
  assert.equal(mesesAte('2026-10-31', HOJE), 0)
  assert.equal(mesesAte('2025-01-01', HOJE), 0) // vencido
})

test('ritmo mensal: média dos últimos meses e casos curtos', () => {
  assert.equal(ritmoMensal([100]), null)
  assert.equal(ritmoMensal([100, 130]), 30)
  // 8 pontos, janela de 6: ignora o ponto 0 e usa (170 - 100) / 6
  assert.ok(Math.abs((ritmoMensal([0, 100, 110, 120, 130, 140, 150, 170]) ?? 0) - 70 / 6) < 1e-9)
  assert.equal(ritmoMensal([200, 150]), -50)
})

test('meta atingida', () => {
  const a = avaliar(1_200, 1_000, 50, '2027-01-01', HOJE)
  assert.equal(a.situacao, 'atingida')
  assert.equal(a.pct, 100)
  assert.equal(a.falta, 0)
  assert.equal(a.aporteMensal, null)
})

test('no ritmo: previsão cabe antes do prazo', () => {
  // faltam 600, ritmo 100/mês → 6 meses; prazo em 12 meses
  const a = avaliar(400, 1_000, 100, '2027-10-01', HOJE)
  assert.equal(a.situacao, 'no_ritmo')
  assert.equal(a.previsaoMeses, 6)
  assert.equal(a.previsaoMes, '2027-04-01')
  assert.equal(a.aporteMensal, 50) // 600 / 12
  assert.equal(a.pct, 40)
})

test('atrasada: ritmo insuficiente, negativo ou prazo vencido', () => {
  assert.equal(avaliar(400, 1_000, 20, '2027-10-01', HOJE).situacao, 'atrasada') // 30 meses > 12
  const parado = avaliar(400, 1_000, -10, '2027-10-01', HOJE)
  assert.equal(parado.situacao, 'atrasada')
  assert.equal(parado.previsaoMeses, null)
  assert.equal(avaliar(400, 1_000, 500, '2026-09-01', HOJE).situacao, 'atrasada')
})

test('sem prazo, sem ritmo e previsão absurda', () => {
  assert.equal(avaliar(400, 1_000, 100, null, HOJE).situacao, 'sem_prazo')
  const s = avaliar(400, 1_000, null, '2027-10-01', HOJE)
  assert.equal(s.situacao, 'acompanhando')
  assert.equal(s.aporteMensal, 50)
  assert.equal(avaliar(1, 1_000_000, 0.5, null, HOJE).previsaoMeses, null) // > 50 anos
})

import { andamentoMeta, type DadosDeMetas, type Meta } from './metas.ts'

const pessoas = [
  { id: 'p1', nome: 'Eu', entra_na_familia: true, ordem: 1 },
  { id: 'p2', nome: 'Esposa', entra_na_familia: true, ordem: 2 },
]
const saldo = (id: string, pessoa: string, inst: string, mes: string, valor: number, moeda: 'BRL' | 'USD') => ({
  id,
  pessoa_id: pessoa,
  instituicao_id: inst,
  mes,
  valor,
  moeda,
  cambio_usd_brl: 5,
  observacao: null,
})
const dados = (taxa: number | null): DadosDeMetas => ({
  pessoas: pessoas as DadosDeMetas['pessoas'],
  saldos: [
    // R$ 200.000 em reais e só US$ 1.000 em dólar
    saldo('1', 'p1', 'bancoA', '2026-09-01', 190_000, 'BRL'),
    saldo('2', 'p1', 'bancoA', '2026-10-01', 200_000, 'BRL'),
    saldo('3', 'p1', 'corretoraB', '2026-09-01', 800, 'USD'),
    saldo('4', 'p1', 'corretoraB', '2026-10-01', 1_000, 'USD'),
  ],
  ativos: [],
  posicoes: [],
  cotacoes: new Map(),
  taxa,
  hojeMes: '2026-10-01',
})
const meta = (parcial: Partial<Meta>): Meta => ({
  id: 'm',
  tipo: 'moeda',
  nome: null,
  pessoa_id: null,
  ativo_id: null,
  classe: null,
  alvo_valor: 5_000,
  alvo_quantidade: null,
  moeda_alvo: 'USD',
  prazo: null,
  ...parcial,
})

test('meta de dólar mede só o que está em dólar, não o patrimônio inteiro', () => {
  const a = andamentoMeta(meta({}), dados(5))
  assert.equal(a.av.atual, 1_000)
  assert.equal(a.av.pct, 20)
  assert.equal(a.av.falta, 4_000)
  assert.equal(a.av.situacao, 'sem_prazo')
  assert.equal(a.ritmo, 200) // de US$ 800 para US$ 1.000 em um mês
})

test('meta de dólar não depende do câmbio de hoje', () => {
  assert.equal(andamentoMeta(meta({}), dados(5)).av.atual, andamentoMeta(meta({}), dados(9)).av.atual)
  assert.equal(andamentoMeta(meta({}), dados(null)).av.atual, 1_000)
})

test('meta de patrimônio continua somando tudo (convertido)', () => {
  const a = andamentoMeta(meta({ tipo: 'patrimonio', moeda_alvo: 'BRL', alvo_valor: 1_000_000 }), dados(5))
  assert.equal(a.av.atual, 200_000 + 1_000 * 5)
})

test('meta de reais mede só os saldos em reais', () => {
  const a = andamentoMeta(meta({ moeda_alvo: 'BRL', alvo_valor: 400_000 }), dados(5))
  assert.equal(a.av.atual, 200_000)
  assert.equal(a.av.pct, 50)
})

test('meta de moeda sem saldos nessa moeda fica em zero, sem erro', () => {
  const d = dados(5)
  const semDolar = { ...d, saldos: d.saldos.filter((s) => s.moeda === 'BRL') }
  const a = andamentoMeta(meta({}), semDolar)
  assert.equal(a.av.atual, 0)
  assert.equal(a.semDados, true)
})
