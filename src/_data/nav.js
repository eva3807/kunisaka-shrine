// サイト共通のメニュー（管理画面の編集対象ではありません）
// short はスマホ下部のタブに出す短い名前。tab:true のものだけ下部タブに出す。
export default [
  { url: "/", label: "トップ", short: "ホーム", tab: true, icon: "home" },
  { url: "/shogatsu/", label: "初詣", short: "初詣", tab: true, icon: "sun", seasonal: true },
  { url: "/yuisho/", label: "由緒・御祭神", short: "由緒" },
  { url: "/gyoji/", label: "行事・暦", short: "行事", tab: true, icon: "calendar" },
  { url: "/jyoyohin/", label: "授与品・御朱印", short: "授与品", tab: true, icon: "omamori" },
  { url: "/sakuhin/", label: "作品", short: "作品" },
  { url: "/news/", label: "お知らせ", short: "お知らせ" },
  { url: "/access/", label: "交通・お問い合わせ", short: "交通", tab: true, icon: "map" }
];
