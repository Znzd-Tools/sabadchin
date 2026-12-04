"use client";

import { useState } from "react";
import { Empty, PageHead, Sheet, Sticker } from "@/components/ui";
import { CATEGORIES, PRIORITIES, catOf, guessCategory, type Priority } from "@/lib/categories";
import { fa, parseToman, short, usd } from "@/lib/format";
import { dayLabel } from "@/lib/jalali";
import { useStore, type Item } from "@/lib/store";

const RANK: Record<Priority, number> = { must: 0, need: 1, want: 2 };

/** Wish-list price in USD (stable) and what it costs in Toman today (drifts up). */
function target(i: Item, rate: number | null) {
  const usdV = i.usd_price ?? (rate ? i.est_toman / (i.rate ?? rate) : null);
  const today = usdV && rate ? usdV * rate : i.est_toman;
  return { usdV, today };
}

export default function BigPage() {
  const s = useStore();
  const [form, setForm] = useState<null | "new" | Item>(null);

  const wish = s.bigItems
    .filter((i) => i.status === "todo")
    .sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.created_at.localeCompare(b.created_at));
  const done = s.bigItems.filter((i) => i.status === "bought").sort((a, b) => (b.bought_at ?? "").localeCompare(a.bought_at ?? ""));

  const wishToday = wish.reduce((t, i) => t + target(i, s.rate).today, 0);
  const wishUsd = wish.reduce((t, i) => t + (target(i, s.rate).usdV ?? 0), 0);
  const doneToman = done.reduce((t, i) => t + (i.actual_toman ?? i.est_toman), 0);
  const doneUsd = done.reduce((t, i) => t + ((i.actual_toman ?? i.est_toman) / (i.rate ?? s.rate ?? Infinity) || 0), 0);

  return (
    <>
      <PageHead
        title="خرید بزرگ"
        sub="لوازم خونه و چیزای یک‌باره. از بودجه ماهانه جداست"
        right={<button className="btn btn-tomato px-4 py-2" onClick={() => setForm("new")}>＋ جدید</button>}
      />
      <div className="flex flex-col gap-4 px-4">
        {wish.length > 0 && (
          <section className="card p-5" style={{ background: "#C9D6FF" }}>
            <div className="text-sm font-extrabold">برای همه‌ی آرزوها امروز لازمه</div>
            <div className="font-display num mt-1 text-4xl">{short(wishToday)} <span className="text-base">تومان</span></div>
            <div className="num text-sm font-bold text-ink-soft" dir="ltr">{wishUsd > 0 ? `≈ $${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(wishUsd)}` : ""}</div>
            <p className="mt-2 text-xs text-ink-soft">قیمت‌ها به دلار ثابت نگه داشته می‌شن، پس تومانشون با نرخ روز عوض می‌شه.</p>
          </section>
        )}

        <section>
          <h2 className="font-display mb-2 px-1 text-2xl">🎯 می‌خوایم بخریم</h2>
          {wish.length === 0 ? (
            <Empty emoji="📽️" title="هنوز چیزی نیست" hint="مثلاً ویدیو پروژکتور. با «جدید» اضافه کن" />
          ) : (
            <div className="flex flex-col gap-2">
              {wish.map((i) => {
                const t = target(i, s.rate);
                const pri = PRIORITIES.find((p) => p.key === i.priority)!;
                const drift = t.today && i.est_toman ? Math.round(((t.today - i.est_toman) / i.est_toman) * 100) : 0;
                return (
                  <div key={i.id} className="card-flat flex items-center gap-3 p-3">
                    <button className="flex min-w-0 flex-1 items-center gap-3 text-start" onClick={() => setForm(i)}>
                      <Sticker cat={i.category} size={44} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-extrabold">{i.title}</div>
                        <div className="truncate text-xs text-ink-soft">{pri.emoji} {pri.label} · {catOf(i.category).label}</div>
                      </div>
                      <div className="text-end">
                        <div className="num font-extrabold">{short(t.today)}</div>
                        <div className="num text-[11px] font-bold text-ink-soft" dir="ltr">
                          {t.usdV ? `$${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(t.usdV)}` : ""}
                          {drift > 0 ? ` · +${fa(drift)}٪` : ""}
                        </div>
                      </div>
                    </button>
                    <button className="btn bg-leaf px-3 py-1.5 text-sm text-white" onClick={() => s.buy(i.id)}>خریدم ✓</button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {done.length > 0 && (
          <section>
            <div className="mb-2 flex items-baseline justify-between px-1">
              <h2 className="font-display text-2xl">✅ خریدیم</h2>
              <span className="num text-xs font-bold text-ink-soft">{short(doneToman)} تومان{doneUsd ? ` · $${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(doneUsd)}` : ""}</span>
            </div>
            <div className="flex flex-col gap-2">
              {done.map((i) => {
                const c = i.actual_toman ?? i.est_toman;
                return (
                  <button key={i.id} className="card-flat flex items-center gap-3 p-3 text-start" onClick={() => setForm(i)}>
                    <Sticker cat={i.category} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-extrabold">{i.title}</div>
                      <div className="text-xs text-ink-soft">{s.nameOf(i.bought_by)} · {i.bought_at ? dayLabel(i.bought_at) : ""}</div>
                    </div>
                    <div className="text-end">
                      <div className="num font-extrabold">{short(c)}</div>
                      <div className="num text-[11px] font-bold text-ink-soft" dir="ltr">{usd(c, i.rate ?? s.rate) ?? ""}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <BigForm form={form} onClose={() => setForm(null)} />
    </>
  );
}

function BigForm({ form, onClose }: { form: null | "new" | Item; onClose: () => void }) {
  const s = useStore();
  const editing = form && form !== "new" ? form : null;
  const [key, setKey] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [url, setUrl] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [pri, setPri] = useState<Priority>("need");

  const k = form === "new" ? "new" : editing?.id ?? null;
  if (form && key !== k) {
    setKey(k);
    setTitle(editing?.title ?? "");
    setPrice(editing ? String((editing.status === "bought" ? editing.actual_toman : editing.est_toman) ?? "") : "");
    setUrl(editing?.url ?? "");
    setCat(editing?.category ?? null);
    setPri(editing?.priority ?? "need");
  }
  const close = () => { setKey(null); onClose(); };
  const toman = parseToman(price);
  const effCat = cat ?? guessCategory(title) ?? "appliance";

  async function save() {
    if (!title.trim()) return;
    if (editing) {
      const patch: Partial<Item> = { title: title.trim(), category: effCat, priority: pri, url: url.trim() || null };
      if (toman !== null) {
        if (editing.status === "bought") patch.actual_toman = toman;
        else {
          patch.est_toman = toman;
          patch.usd_price = s.rate && toman > 0 ? toman / s.rate : editing.usd_price;
        }
      }
      await s.updateItem(editing.id, patch);
    } else {
      await s.addItem({ title, category: effCat, priority: pri, est_toman: toman ?? 0, kind: "big", url });
    }
    close();
  }

  return (
    <Sheet open={!!form} onClose={close} title={editing ? "ویرایش" : "خرید بزرگ جدید"}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Sticker cat={effCat} size={48} />
          <input autoFocus={!editing} className="field text-lg font-bold" placeholder="مثلاً ویدیو پروژکتور" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <input className="field num text-lg font-bold" inputMode="decimal" placeholder={editing?.status === "bought" ? "قیمتی که خریدی" : "قیمت هدف، مثلاً ۳۵ میلیون"} value={price} onChange={(e) => setPrice(e.target.value)} />
          <div className="num mt-1 flex h-5 justify-between px-1 text-sm font-bold text-ink-soft">
            <span>{toman ? `${fa(toman)} تومان` : ""}</span>
            <span dir="ltr">{toman && usd(toman, s.rate) ? `≈ ${usd(toman, s.rate)}` : ""}</span>
          </div>
        </div>
        <input className="field" dir="ltr" inputMode="url" placeholder="لینک محصول (اختیاری)" value={url} onChange={(e) => setUrl(e.target.value)} />
        <div className="grid grid-cols-3 gap-2">
          {PRIORITIES.map((p) => (
            <button key={p.key} onClick={() => setPri(p.key)} className="rounded-2xl border-2 border-ink py-2 text-sm font-extrabold" style={{ background: pri === p.key ? p.color : p.soft, color: pri === p.key ? "#fff" : "inherit" }}>
              {p.emoji} {p.label}
            </button>
          ))}
        </div>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {CATEGORIES.map((c) => <button key={c.key} className="chip" data-on={effCat === c.key} onClick={() => setCat(c.key)}>{c.emoji} {c.label}</button>)}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button className="btn btn-tomato" disabled={!title.trim()} onClick={save}>ذخیره</button>
          {editing && <button className="btn bg-white" onClick={async () => { await s.removeItem(editing.id); close(); }}>🗑️ حذف</button>}
        </div>
        {editing?.url && <a className="text-center text-sm font-bold text-sky" href={editing.url} target="_blank" rel="noreferrer">باز کردن لینک محصول ↗</a>}
      </div>
    </Sheet>
  );
}
