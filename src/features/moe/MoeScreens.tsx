// Moe screens for Paytrume (React Native / Expo style) — staged test build, flag OFF by default.
// Brand (Anthony 2026-12-07; brightened 2026-12-25): the one Paytrume
// orange is the brighter burnt orange #D4672B, light tint #E38B5C,
// dark #B34A1A,
// off-white #F6F2EE, dark text #090814. Green is MOWA, never used here.
// State comes from ./state-machine.js. Touch always works.
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

const C = { primary:'#D4672B', light:'#E38B5C', dark:'#B34A1A', bg:'#F6F2EE', text:'#090814' };
export type Props = any; // same prop shape as ui/mowa/MoeScreens.tsx, minus theme

const Btn = ({label,onPress,primary}:any) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={[s.btn, primary && {backgroundColor:C.primary}]}>
    <Text style={[s.btnText, primary && {color:'#FFFFFF'}]}>{label}</Text></Pressable>);

export function MoeButton(p: Props) {
  if (p.state === 'disabled') return null;
  const listening = p.state === 'listening';
  return <Pressable accessibilityRole="button"
      accessibilityLabel={listening ? 'Listening. Tap to stop' : 'Ask Moe'}
      onPress={listening ? (p.onStop || p.onCancel) : p.onMic} // Stop finishes the clip; Cancel below discards it
      style={[s.mic, listening && {borderWidth:3, borderColor:C.light}]}>
    <Text style={{color:'#FFFFFF',fontWeight:'700'}}>{listening ? 'Stop' : 'Moe'}</Text></Pressable>;
}

export function MoePanel(p: Props) {
  if (p.state === 'consent') { const c = p.consentCopy; return <View style={s.box}>
    <Text style={s.h}>{c.title}</Text><Text>{c.intro}</Text>
    <Text style={s.h2}>What is collected</Text>{c.collected.map((x:string)=><Text key={x}>• {x}</Text>)}
    <Text style={s.h2}>What is not collected</Text>{c.notCollected.map((x:string)=><Text key={x}>• {x}</Text>)}
    <Text>{c.learning}</Text>
    <Btn primary label={c.buttons.useWithoutLearning} onPress={()=>p.onConsent('use_without_learning')} />
    <Btn label={c.buttons.turnOnLearning} onPress={()=>p.onConsent('turn_on_learning')} />
    <Btn label={c.buttons.notNow} onPress={()=>p.onConsent('not_now')} /></View>; }
  if (p.state === 'money_confirm') return <View style={s.box}>
    <Text style={s.h}>{p.moneyLabel}</Text><Text>{p.reply}</Text>
    <Text>Moe will not move money. Check the amount in Paytrume and tap there, with the normal security check.</Text>
    <Btn primary label="Open in app" onPress={p.onOpenMoneyInApp} />
    <Btn label="Cancel" onPress={p.onCancel} /></View>;  // touch only, no voice yes
  return <View style={s.box} accessibilityLiveRegion="polite">
    <MoeButton {...p} />
    {p.state==='listening' && <Text>Listening… say a screen or button name.</Text>}
    {p.state==='thinking' && <Text>Thinking…</Text>}
    {!!p.transcript && <Text>You said: {p.transcript}</Text>}
    {!!p.reply && <Text>{p.reply}</Text>}
    {p.state==='ambiguous' && (p.candidates||[]).map((c:any)=>
      <Btn key={c.id} label={c.label} onPress={()=>p.onChoose(c.id)} />)}
    {p.state!=='idle' && <Btn label="Cancel" onPress={p.onCancel} />}</View>;
}

export function MoeSettings(p: Props) {
  return <View style={s.box}><Text style={s.h}>Moe</Text>
    <Text>Learning is {p.learning ? 'on' : 'off'}. Voice recordings are not kept by default.</Text>
    <Btn label={p.learning ? 'Turn off learning' : 'Turn on learning'}
      onPress={()=>p.onConsent(p.learning ? 'revoke' : 'turn_on_learning')} />
    <Btn label="Delete my Moe data" onPress={p.onDeleteData} /></View>;
}
const s = StyleSheet.create({
  box:{backgroundColor:C.bg,borderRadius:16,padding:16,gap:10},
  h:{fontSize:20,fontWeight:'700',color:C.text}, h2:{fontSize:16,fontWeight:'700',color:C.dark},
  mic:{width:64,height:64,borderRadius:32,backgroundColor:C.primary,alignItems:'center',justifyContent:'center'},
  btn:{minHeight:48,borderRadius:12,borderWidth:1,borderColor:C.primary,alignItems:'center',justifyContent:'center',paddingHorizontal:12},
  btnText:{color:C.dark,fontWeight:'600'},
});
