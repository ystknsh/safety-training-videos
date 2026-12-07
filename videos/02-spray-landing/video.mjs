// Video 02 — a crop sprayer that moved after landing (JTSB AA2026-1-1, accident on 21 June 2024). Every fact in the
// narration comes from the report's text (1.1, 2.1, 2.2, 2.9, 3, 4, 5); nothing is added from elsewhere.
// `seconds` is each beat's length: at least its narration (measured from the generated audio) plus a margin.
export default {
  title: "着陸したあとに動き出した農薬散布ドローン",
  description: "運輸安全委員会 航空事故調査報告書 AA2026-1-1（2024年の事故）にもとづく再現。着陸した散布用ドローンが横へ動き出し、約9 m 先の補助者の両手にプロペラが当たった。",
  prelude: ["world.js", "real-speed.js"],
  style: "style.html",
  bgm: {
    prompt: "Calm, serious instrumental underscore for a workplace safety training video. Soft sustained synth pads, a slow muted piano motif and light low pulse, about 80 BPM, neutral and attentive mood, no drums hits, no build-ups, no vocals. Even level throughout so it can sit under narration.",
    seconds: 215,   // longer than the video (about 187 s): the music fades out over its last seconds
    volume: 0.1,
  },
  beats: [
    {
      id: "title", kind: "three", seconds: 10,
      text: "農薬散布のドローンが、着陸したあとに動き出す。2024年、福島県で実際に起きた事故です。",
    },
    {
      id: "setup", kind: "three", seconds: 26.2, padding: 0,
      text: "水田に除草剤をまく作業の途中でした。機体は、あらかじめ決めた散布の線に沿って、自動で飛ぶモードに入っています。バッテリーの残りが30パーセントを切ったため、操縦者は交換のために、機体を手動で、あぜ道に着陸させました。補助者は、操縦者の左斜め前、着陸した場所からおよそ9メートルのところで、タブレットを見ていました。",
    },
    {
      // Real speed, its sentences on the motion (scenes/real-speed.js). padding 0 here and on "setup": the three beats
      // from the setup to the impact are one continuous motion, so no held frame may sit between them.
      id: "reconstruction", kind: "three", seconds: 12.2, padding: 0,
      text: "着陸のあと、操縦者はプロペラの回転を下げました。ところが、回転は再び上がり、機体は左に大きく傾いたまま、西へ滑り出しました。",
    },
    {
      id: "impact", kind: "three", seconds: 13.5,
      text: "補助者の両手に、回転するプロペラが当たりました。着陸してから、10秒もたっていません。右手の指の骨折と、左の尺骨神経の断裂。重いけがでした。",
    },
    {
      id: "slowmotion", kind: "three", seconds: 38,
      text: "何が起きていたのか、飛行の記録で見ます。機体は、自動散布のモードのままでした。操縦者は、モーターが止まる前にスティックを中央へ戻しました。出力が最小のまま1秒以上続かなかったため、着陸と判定されず、回転が再び上がったと推定されています。止めようとスティックを下げたとき、わずかに左にも入りました。機体はこれを、散布の線を左へ4メートル移す指示として受け取り、横へ動き出したと考えられています。",
    },
    {
      id: "drift", kind: "three", seconds: 44,
      text: "では、なぜ4メートルで止まらず、9メートル先まで行ったのか。記録では、機体は目標を超えて、約55度まで傾いています。左のスキッドを地面に着けたまま横へ動き出したため、左のプロペラが地面に当たって折れ、機体は立て直せないまま、傾き続けたと考えられています。そこへ、スティックが一番上まで上げられます。操縦者が、とっさに機体を制御しようとした可能性があります。傾いたままスティックが上げられたことで、機体は西へ秒速5.6メートルまで加速し、補助者に達したと考えられています。",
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
