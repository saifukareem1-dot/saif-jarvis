import React, { useEffect, useState } from "react";
import {SafeAreaView, View, Text, TouchableOpacity, ScrollView, TextInput,
  StyleSheet, StatusBar, Switch, Alert, BackHandler} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import * as Speech from "expo-speech";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";

const API_URL = "https://saif-jarvis-api.saifukareem1.workers.dev/chat";
const C = {
  bg: "#070B16", panel: "rgba(20,30,55,0.78)", border: "rgba(126,178,255,0.24)",
  cyan: "#58E6FF", violet: "#A78BFA", green: "#56F0B0",
  text: "#F4F7FF", muted: "#93A4C5", pink: "#FF79C6"
};

const PLUGINS = [
  {id:"openai",name:"AI Provider",desc:"Connect an AI API or local model",group:"AI"},
  {id:"gmail",name:"Gmail",desc:"Email search, summaries and drafts",group:"Communication"},
  {id:"outlook",name:"Outlook",desc:"Mail and calendar workflows",group:"Communication"},
  {id:"gcal",name:"Google Calendar",desc:"Events, availability and reminders",group:"Productivity"},
  {id:"whatsapp",name:"WhatsApp",desc:"Approved share and Business API workflows",group:"Social"},
  {id:"instagram",name:"Instagram",desc:"Professional account publishing and insights",group:"Social"},
  {id:"leadrat",name:"LeadRat CRM",desc:"Lead follow-up and sales pipeline",group:"Business"},
  {id:"teamsaif",name:"TEAM SAIF",desc:"Team KPIs, EOD and site visits",group:"Business"},
  {id:"drive",name:"Google Drive",desc:"Files and reports",group:"Storage"},
  {id:"supabase",name:"Supabase",desc:"Secure database and sync",group:"Storage"}
];

function Glass({children, style}) {
  return <View style={[styles.glass, style]}><BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill}/>{children}</View>;
}
function Tag({children,color=C.cyan}) {
  return <View style={[styles.tag,{borderColor:color+"66"}]}><Text style={{color,fontSize:10,fontWeight:"800",letterSpacing:1}}>{children}</Text></View>;
}
function Action({title,sub,onPress,color=C.cyan}) {
  return <TouchableOpacity onPress={onPress} style={styles.action}>
    <View style={[styles.dot,{backgroundColor:color}]}/>
    <View style={{flex:1}}><Text style={styles.actionTitle}>{title}</Text><Text style={styles.small}>{sub}</Text></View>
    <Text style={{color,fontSize:20}}>›</Text>
  </TouchableOpacity>;
}
export default function App() {
  const [tab,setTab] = useState("HOME");
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (tab !== "HOME") {
          setTab("HOME");
          return true;
        }
        return false;
      }
    );
    return () => subscription.remove();
  }, [tab]);

  const [plugins,setPlugins] = useState({});
  const [chat,setChat] = useState([{role:"jarvis",text:"Good day. SAIF JARVIS is online. What shall we work on?"}]);
  const [draft,setDraft] = useState("");
  const [sending,setSending] = useState(false);
  const [listening,setListening] = useState(false);

  useSpeechRecognitionEvent("result", (event) => {
    const transcript = event.results?.[0]?.transcript;
    if (transcript) setDraft(transcript);
  });
  useSpeechRecognitionEvent("start", () => setListening(true));
  useSpeechRecognitionEvent("end", () => setListening(false));
  useSpeechRecognitionEvent("error", (event) => {
    setListening(false);
    Alert.alert("Voice recognition", event.message || event.error || "Please try again.");
  });
  const [name,setName] = useState("Saifullah");
  const [ready,setReady] = useState(false);

  useEffect(()=>{(async()=>{
    try {
      const saved=await AsyncStorage.getItem("jarvis.plugins");
      if(saved) setPlugins(JSON.parse(saved));
      const n=await AsyncStorage.getItem("jarvis.name"); if(n) setName(n);
    } catch(e) {}
    setReady(true);
  })();},[]);
  const togglePlugin = async (id,val) => {
    const next={...plugins,[id]:val}; setPlugins(next);
    await AsyncStorage.setItem("jarvis.plugins",JSON.stringify(next));
  };
  const say = (s) => Speech.speak(s,{
    language: /[\\u0B80-\\u0BFF]/.test(s) ? "ta-IN" : "en-IN",
    rate: 0.96
  });

  const startListening = async () => {
    try {
      if (listening) {
        ExpoSpeechRecognitionModule.stop();
        return;
      }
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Microphone permission", "Please allow microphone access for SAIF JARVIS.");
        return;
      }
      setDraft("");
      ExpoSpeechRecognitionModule.start({
        lang: "ta-IN",
        interimResults: true,
        continuous: false,
        maxAlternatives: 1
      });
    } catch (error) {
      setListening(false);
      Alert.alert("Voice unavailable", error.message || "Please check your phone's speech recognition settings.");
    }
  };
  const send = async () => {
    const msg = draft.trim();
    if (!msg || sending) return;

    const history = [
      ...chat.filter((m, i) => !(i === 0 && m.role === "jarvis")),
      { role: "you", text: msg }
    ]
      .filter(m => m.role === "you" || m.role === "jarvis")
      .slice(-20);

    setChat(c => [...c, { role: "you", text: msg }]);
    setDraft("");
    setSending(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request failed (" + response.status + ")");

      setChat(c => [...c, {
        role: "jarvis",
        text: data.reply || "I received an empty response."
      }]);
    } catch (error) {
      setChat(c => [...c, {
        role: "jarvis",
        text: "I couldn't connect to Gemini: " + (error.message || "Please try again.")
      }]);
    } finally {
      setSending(false);
    }
  };
  const header = <View style={styles.header}>
    <View><Text style={styles.brand}>SAIF<Text style={{color:C.cyan}}> JARVIS</Text></Text><Text style={styles.kicker}>PERSONAL INTELLIGENCE SYSTEM</Text></View>
    <Tag color={C.green}>● LOCAL MODE</Tag>
  </View>;

  const home = <ScrollView showsVerticalScrollIndicator={false}>
    <Glass style={styles.hero}>
      <Text style={styles.kicker}>WELCOME BACK</Text>
      <Text style={styles.heroTitle}>{name.toUpperCase()}</Text>
      <Text style={styles.heroSub}>Your life. Your business. One command centre.</Text>
      <View style={styles.orbWrap}><View style={styles.orbOuter}><View style={styles.orbInner}><Text style={{fontSize:32}}>✦</Text></View></View></View>
      <TouchableOpacity style={styles.primary} onPress={()=>setTab("JARVIS")}><Text style={styles.primaryText}>✦  TALK TO JARVIS</Text></TouchableOpacity>
    </Glass>
    <View style={styles.sectionHead}><Text style={styles.section}>COMMAND DECK</Text><Tag>QUICK ACCESS</Tag></View>
    <View style={styles.grid}>
      {[
        ["BUSINESS","Sales, team and CRM",C.cyan,"BUSINESS"],
        ["MY LIFE","Tasks and finances",C.violet,"LIFE"],
        ["PLUGIN HUB","Connect your tools",C.green,"PLUGINS"],
        ["AI ASSISTANT","Ask and command",C.pink,"JARVIS"]
      ].map(x=><TouchableOpacity key={x[0]} onPress={()=>setTab(x[3])} style={styles.tile}>
        <Text style={{color:x[2],fontSize:22}}>◈</Text><Text style={styles.tileTitle}>{x[0]}</Text><Text style={styles.small}>{x[1]}</Text>
      </TouchableOpacity>)}
    </View>
    <Glass style={styles.status}>
      <Text style={styles.section}>SYSTEM STATUS</Text>
      <View style={styles.statusRow}><Text style={styles.small}>Installed integrations</Text><Text style={styles.metric}>{Object.values(plugins).filter(Boolean).length}/{PLUGINS.length}</Text></View>
      <View style={styles.statusRow}><Text style={styles.small}>Assistant mode</Text><Text style={{color:C.green,fontWeight:"800"}}>LOCAL DEMO</Text></View>
      <Text style={styles.note}>Live account actions become available after secure provider connections are configured.</Text>
    </Glass>
  </ScrollView>;

  const assistant = <View style={{flex:1}}>
    <Glass style={styles.chatIntro}><Tag>JARVIS CORE</Tag><Text style={styles.heroTitle}>At your command.</Text><Text style={styles.small}>Voice output is enabled. Connect an AI provider for live answers.</Text></Glass>
    <ScrollView style={{flex:1}} contentContainerStyle={{gap:10,paddingVertical:12}}>
      {chat.map((m,i)=><View key={i} style={[styles.bubble,m.role==="you"?styles.userBubble:styles.botBubble]}>
        <Text style={{color:m.role==="you"?C.cyan:C.violet,fontSize:10,fontWeight:"900",marginBottom:5}}>{m.role==="you"?"YOU":"JARVIS"}</Text>
        <Text style={styles.body}>{m.text}</Text>
        {m.role==="jarvis" && <TouchableOpacity onPress={()=>say(m.text)}><Text style={{color:C.cyan,marginTop:8}}>▶  READ ALOUD</Text></TouchableOpacity>}
      </View>)}
    </ScrollView>
    <View style={styles.composer}><TextInput value={draft} onChangeText={setDraft} placeholder="Give Jarvis a command..." placeholderTextColor={C.muted} style={styles.input}/><TouchableOpacity onPress={startListening} style={[styles.send,{marginRight:8,backgroundColor:listening?C.pink:C.violet}]}><Text style={{color:C.bg,fontWeight:"900"}}>{listening?"■":"🎙"}</Text></TouchableOpacity><TouchableOpacity onPress={send} style={styles.send}><Text style={{color:C.bg,fontWeight:"900"}}>➤</Text></TouchableOpacity></View>
  </View>;

  const business = <ScrollView>
    <Glass style={styles.pageHero}><Tag>BUSINESS INTELLIGENCE</Tag><Text style={styles.heroTitle}>TEAM SAIF HQ</Text><Text style={styles.small}>Your sales command centre.</Text></Glass>
    <Action title="LeadRat CRM" sub="Leads, status, follow-ups and pipeline" onPress={()=>Alert.alert("LeadRat","Connect LeadRat from Plugin Hub. API access and permissions may be required.")}/>
    <Action title="Team performance" sub="RM productivity, calls, SV, F2F and EOD" color={C.violet} onPress={()=>Alert.alert("TEAM SAIF","Connect your TEAM SAIF data source to load live KPIs.")}/>
    <Action title="Revenue dashboard" sub="Brokerage, targets and achievement" color={C.green} onPress={()=>Alert.alert("Revenue","Live revenue requires a connected data source.")}/>
    <Action title="Sales follow-up desk" sub="Priorities and reminders" color={C.pink} onPress={()=>setTab("LIFE")}/>
    <Text style={styles.note}>Business figures shown here are not fabricated. Connect your CRM or database to display real records.</Text>
  </ScrollView>;

  const life = <ScrollView>
    <Glass style={styles.pageHero}><Tag>PERSONAL OPERATING SYSTEM</Tag><Text style={styles.heroTitle}>MY LIFE</Text><Text style={styles.small}>Plan your day. Keep your priorities visible.</Text></Glass>
    <Action title="Daily planner" sub="Tasks, priorities and reminders" onPress={()=>Alert.alert("Planner","Calendar and reminder integration can be enabled in Plugin Hub.")}/>
    <Action title="Money cockpit" sub="Expenses, savings and financial goals" color={C.green} onPress={()=>Alert.alert("Money cockpit","Add your financial records in a future connected version.")}/>
    <Action title="Personal memory" sub="Preferences and important notes" color={C.violet} onPress={()=>Alert.alert("Memory","This starter stores plugin toggles locally. Secure synced memory is a next integration.")}/>
    <Action title="Daily briefing" sub="One summary of your day" color={C.pink} onPress={()=>say("Your Jarvis daily briefing is ready once your calendar and task sources are connected.")}/>
  </ScrollView>;

  const pluginHub = <ScrollView>
    <Glass style={styles.pageHero}><Tag>INTEGRATION MARKET</Tag><Text style={styles.heroTitle}>PLUGIN HUB</Text><Text style={styles.small}>Enable only the services you want. Connections are not made until you configure them.</Text></Glass>
    {["AI","Communication","Social","Business","Productivity","Storage"].map(group=><View key={group}>
      <Text style={styles.section}>{group.toUpperCase()}</Text>
      {PLUGINS.filter(p=>p.group===group).map(p=><Glass key={p.id} style={styles.plugin}>
        <View style={{flex:1,paddingRight:8}}><Text style={styles.actionTitle}>{p.name}</Text><Text style={styles.small}>{p.desc}</Text><Text style={{color:plugins[p.id]?C.green:C.muted,fontSize:10,marginTop:6,fontWeight:"800"}}>{plugins[p.id]?"ENABLED LOCALLY":"NOT CONNECTED"}</Text></View>
        <Switch value={!!plugins[p.id]} onValueChange={v=>togglePlugin(p.id,v)} trackColor={{false:"#35415B",true:"#256B78"}} thumbColor={plugins[p.id]?C.cyan:"#D4D9E5"}/>
      </Glass>)}
    </View>)}
    <Text style={styles.note}>Switches in this starter are local preferences only. They do not authenticate or connect accounts. Each live integration needs its official API, OAuth consent and secure backend configuration.</Text>
  </ScrollView>;

  const screens={HOME:home,JARVIS:assistant,BUSINESS:business,LIFE:life,PLUGINS:pluginHub};
  return <LinearGradient colors={["#070B16","#10152B","#090D1C"]} style={{flex:1}}>
    <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content"/>{header}
      <View style={{flex:1}}>{screens[tab]}</View>
      <View style={styles.nav}>{[["HOME","⌂"],["JARVIS","✦"],["BUSINESS","◈"],["LIFE","♡"],["PLUGINS","▦"]].map(([k,ic])=>
        <TouchableOpacity key={k} onPress={()=>setTab(k)} style={styles.navItem}><Text style={{fontSize:19,color:tab===k?C.cyan:C.muted}}>{ic}</Text><Text style={{fontSize:9,color:tab===k?C.cyan:C.muted,fontWeight:"800"}}>{k}</Text></TouchableOpacity>)}</View>
    </SafeAreaView>
  </LinearGradient>;
}
const styles=StyleSheet.create({
 safe:{flex:1,paddingHorizontal:16,paddingTop:8},header:{height:58,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 brand:{fontSize:21,fontWeight:"900",color:C.text,letterSpacing:2},kicker:{fontSize:9,color:C.muted,letterSpacing:2,marginTop:3},
 glass:{backgroundColor:C.panel,borderWidth:1,borderColor:C.border,borderRadius:22,padding:16,overflow:"hidden",marginBottom:13},
 hero:{marginTop:8,alignItems:"center",paddingVertical:22},heroTitle:{fontSize:27,color:C.text,fontWeight:"900",letterSpacing:2,marginTop:7},heroSub:{fontSize:12,color:C.muted,marginTop:6,textAlign:"center"},
 orbWrap:{padding:18},orbOuter:{width:112,height:112,borderRadius:56,borderWidth:1,borderColor:C.cyan,alignItems:"center",justifyContent:"center",shadowColor:C.cyan,shadowOpacity:.7,shadowRadius:22,elevation:10},orbInner:{width:82,height:82,borderRadius:41,backgroundColor:"#18304A",borderWidth:1,borderColor:C.violet,alignItems:"center",justifyContent:"center"},
 primary:{backgroundColor:C.cyan,paddingVertical:14,paddingHorizontal:24,borderRadius:14,minWidth:210,alignItems:"center"},primaryText:{color:C.bg,fontWeight:"900",letterSpacing:1},
 sectionHead:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:6,marginBottom:12},section:{fontSize:11,color:C.cyan,fontWeight:"900",letterSpacing:2,marginBottom:10,marginTop:8},
 tag:{borderWidth:1,borderRadius:20,paddingHorizontal:9,paddingVertical:5,backgroundColor:"rgba(50,90,130,0.12)"},
 grid:{flexDirection:"row",flexWrap:"wrap",gap:10},tile:{width:"48%",backgroundColor:"rgba(22,32,58,.8)",borderWidth:1,borderColor:C.border,borderRadius:18,padding:15,minHeight:105},tileTitle:{color:C.text,fontWeight:"900",fontSize:12,marginTop:9,letterSpacing:1},
 small:{fontSize:11,color:C.muted,lineHeight:17},status:{marginTop:15},statusRow:{flexDirection:"row",justifyContent:"space-between",paddingVertical:8,borderBottomWidth:1,borderBottomColor:"rgba(255,255,255,.07)"},metric:{color:C.green,fontWeight:"900"},note:{fontSize:10,color:C.muted,lineHeight:16,marginVertical:10},
 pageHero:{marginTop:10,paddingVertical:20},action:{flexDirection:"row",alignItems:"center",gap:12,padding:16,backgroundColor:"rgba(20,30,55,.65)",borderWidth:1,borderColor:C.border,borderRadius:17,marginBottom:10},dot:{width:8,height:8,borderRadius:5},actionTitle:{fontSize:13,color:C.text,fontWeight:"800",marginBottom:3},
 plugin:{flexDirection:"row",alignItems:"center",padding:14,marginBottom:8},chatIntro:{marginTop:8},bubble:{padding:14,borderRadius:17,borderWidth:1,maxWidth:"92%"},userBubble:{alignSelf:"flex-end",backgroundColor:"rgba(30,90,115,.35)",borderColor:"rgba(88,230,255,.3)"},botBubble:{alignSelf:"flex-start",backgroundColor:"rgba(42,35,80,.42)",borderColor:"rgba(167,139,250,.3)"},body:{fontSize:13,color:C.text,lineHeight:19},
 composer:{flexDirection:"row",gap:8,alignItems:"center",paddingVertical:8},input:{flex:1,backgroundColor:"#151D34",borderWidth:1,borderColor:C.border,borderRadius:15,paddingHorizontal:14,paddingVertical:12,color:C.text,minHeight:48},send:{width:48,height:48,borderRadius:15,backgroundColor:C.cyan,alignItems:"center",justifyContent:"center"},
 nav:{height:62,borderTopWidth:1,borderTopColor:C.border,flexDirection:"row",justifyContent:"space-around",alignItems:"center"},navItem:{alignItems:"center",gap:3,flex:1}
});
