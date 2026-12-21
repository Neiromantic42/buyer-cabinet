import { useState } from 'react'
import order from './order.json'
import { STEPS, VIEWS, type Status } from './statuses'

const rub = (kopecks: number) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: order.currency, maximumFractionDigits: kopecks % 100 ? 2 : 0 }).format(kopecks / 100)
type Item = (typeof order.items)[number]
const initial = (): Status => { const h = location.hash.slice(1); return h in VIEWS ? (h as Status) : 'processing' }

function Row({ item, quoted }: { item: Item; quoted: boolean }) {
  const offer = quoted && item.status === 'matched'
  return (
    <li className={offer ? 'item' : 'item waiting'}>
      <span className="num">{item.id}</span>
      <div><small>Вы просили</small><p>{item.clientName}</p></div>
      <div>
        <small>Мы предлагаем</small>
        {offer ? <><p className="strong">{item.supplierName}</p><small>Артикул {item.supplierSku}. Отгрузка: {item.shippingEta ?? 'срок уточняется'}</small></>
          : <p className="badge">Ожидает подбора</p>}
      </div>
      <div className="money">
        <span>{item.quantity} {item.unit}{offer && <> × {rub(item.unitPriceKopecks!)}</>}</span>
        <b>{offer ? rub(item.lineTotalKopecks!) : 'Цена пока неизвестна'}</b>
      </div>
    </li>
  )
}

export default function App() {
  const [status, setStatus] = useState<Status>(initial)
  const view = VIEWS[status]
  const quoted = status !== 'received'
  const go = (s: Status) => { setStatus(s); history.replaceState(null, '', '#' + s) }
  const total = order.items.reduce((sum, i) => sum + (i.lineTotalKopecks ?? 0), 0)

  return (
    <>
      <nav aria-label="Демонстрация состояний">
        <span>Демо-режим, состояние заявки:</span>
        {(Object.keys(VIEWS) as Status[]).map(s => <button key={s} aria-pressed={s === status} onClick={() => go(s)}>{VIEWS[s].demo}</button>)}
      </nav>
      <main>
        <header>
          <p>Заявка №{order.number}</p>
          <div aria-live="polite"><h1>{view.title}</h1><p>{view.text}</p></div>
          {view.step >= 0 && <ol className="steps">{STEPS.map((name, i) =>
            <li key={name} className={i < view.step ? 'done' : i === view.step ? 'now' : ''} aria-current={i === view.step ? 'step' : undefined}>
              {name}<small>{i < view.step ? 'Пройдено' : i === view.step ? 'Сейчас' : 'Впереди'}</small>
            </li>)}</ol>}
          <div className={view.action ? 'next act' : 'next'}>
            <p><b>{view.action ? 'Нужно ваше действие' : 'Что дальше'}</b>{view.next}</p>
            {view.action && <button className="primary" onClick={() => go(view.action!.to)}>{view.action.label}</button>}
          </div>
        </header>

        <aside>
          <p>Оплата: <b>{view.payment}</b></p>
          {quoted ? <>
            <p className="total">{rub(total)}</p>
            <p>{status === 'cancelled' ? 'Заявка отменена. Сумма показана справочно и не подлежит оплате.' : status === 'processing' || status === 'clarification'
              ? 'За 9 из 10 позиций. Итог может измениться после подбора оставшейся.'
              : 'За 9 из 10 позиций. Позиция 10 в эту сумму не входит.'}</p>
          </> : <p>{status === 'received' ? 'Сумма появится после подбора товаров.' : 'Заявка отменена.'}</p>}
          {view.invoice && <>
            <a className="primary" href={`${import.meta.env.BASE_URL}materials/${order.invoice.filename}`} download={order.invoice.filename}>Скачать учебный счёт PDF</a>
            <p className="muted">{view.invoice} № {order.invoice.number}. Учебный документ, не предназначен для оплаты и не подтверждает реальную оплату.{status === 'paid' && ' PDF статичный: в нём сохранён исходный статус «не оплачено».'}</p>
          </>}
        </aside>

        <section>
          <h2>Товары в заявке: {order.items.length}</h2>
          <ul>{order.items.map(i => <Row key={i.id} item={i} quoted={quoted} />)}</ul>
        </section>

        <details>
          <summary>Реквизиты плательщика: {order.payer.name}</summary>
          <dl>
            <dt>ИНН</dt><dd>{order.payer.inn}</dd><dt>КПП</dt><dd>{order.payer.kpp}</dd>
            <dt>Адрес</dt><dd>{order.payer.address}</dd><dt>Email</dt><dd>{order.payer.email}</dd>
          </dl>
          <p className="muted">{order.payer.note}</p>
        </details>
      </main>
    </>
  )
}
