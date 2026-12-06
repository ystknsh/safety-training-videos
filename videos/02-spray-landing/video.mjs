// Video 02 — a crop sprayer that moved after landing (JTSB AA2026-1-1, accident on 21 June 2024). Every fact in the
// narration comes from the report's text (1.1, 2.1, 2.2, 2.9, 3, 4, 5); nothing is added from elsewhere.
// `seconds` is each beat's length: at least its narration (measured from the generated audio) plus a margin.
export default {
  title: "着陸したあとに動き出した農薬散布ドローン",
  description: "運輸安全委員会 航空事故調査報告書 AA2026-1-1（2024年の事故）にもとづく再現。着陸した散布用ドローンが横へ動き出し、約9 m 先の補助者の両手にプロペラが当たった。",
  prelude: ["world.js"],
  style: "style.html",
  bgm: {
    prompt: "Calm, serious instrumental underscore for a workplace safety training video. Soft sustained synth pads, a slow muted piano motif and light low pulse, about 80 BPM, neutral and attentive mood, no drums hits, no build-ups, no vocals. Even level throughout so it can sit under narration.",
    seconds: 150,
    volume: 0.1,
  },
  beats: [
    {
      id: "title", kind: "three", seconds: 10,
      text: "農薬散布のドローンが、着陸したあとに動き出す。2024年、福島県で実際に起きた事故です。",
    },
    {
      id: "setup", kind: "three", seconds: 29,
      text: "水田に除草剤をまく作業の途中でした。機体は、あらかじめ決めた散布の線に沿って、自動で飛ぶモードに入っています。バッテリーの残りが30パーセントを切ったため、操縦者は交換のために、機体を手動で、あぜ道に着陸させました。補助者は、操縦者の左斜め前で、タブレットを持って、バッテリーの残りを見ていました。",
    },
    {
      id: "reconstruction", kind: "three", seconds: 33,
      text: "着陸のあと、操縦者はプロペラの回転を下げました。ところが回転は、意図に反して、再び上がります。機体は左に大きく傾き、地面を擦りながら、西へ滑り出しました。速さは最大で秒速5.6メートル。およそ9メートル先にいた補助者の両手に、回転するプロペラが当たりました。右手の指の骨折と、左の尺骨神経の断裂。重いけがでした。",
    },
    {
      id: "slowmotion", kind: "three", seconds: 38,
      text: "何が起きていたのか、飛行の記録で見ます。機体は、自動散布のモードのままでした。操縦者は、モーターが止まる前にスティックを中央へ戻しました。出力が最小のまま1秒以上続かなかったため、着陸と判定されず、回転が再び上がったと推定されています。止めようとスティックを下げたとき、わずかに左にも入りました。機体はこれを、散布の線を左へ4メートル移す指示として受け取り、横へ動き出したと考えられています。",
    },
    {
      id: "procedure", kind: "three", seconds: 32,
      text: "正しい手順です。まず、着陸の前に、手動のGPSモードに切り替え、着陸したら、モーターが止まるまでスティックを下げ続けること。次に、操縦者と補助者は、機体から20メートル以上離れ、バッテリーの係は、操縦者の後ろに立つこと。そして、機体が思わぬ動きをしたら、すぐに緊急停止すること。操縦者は緊急停止を知っていましたが、着陸していたため、使いませんでした。",
    },
    {
      id: "source", kind: "html", seconds: 7,
      text: "出典は、運輸安全委員会の航空事故調査報告書です。",
    },
  ],
};
