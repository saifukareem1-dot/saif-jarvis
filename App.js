import React, {useEffect, useState} from "react";
import {
  SafeAreaView, View, Text, TouchableOpacity, ScrollView,
  TextInput, StyleSheet, StatusBar, Switch, Alert, BackHandler
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {LinearGradient} from "expo-linear-gradient";
import {BlurView} from "expo-blur";
import * as Speech from "expo-speech";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent
} from "expo-speech-recognition";

const API_URL = "https://saif-jarvis-api.saifukareem1.workers.dev/chat";

const C = {
  bg:"#070B16", panel:"#121B30", border:"rgba(126,178,255,0.22)",
  cyan:"#58E6FF", violet:"#A78BFA", green:"#56F0B0",
  text:"#F4F7FF", muted:"#93A4C5", pink:"#FF79C6"
};

const PLUGINS = [
  {id:"openai",name:"AI Provider",group:"AI"},
  {id:"gmail",name:"Gmail",group:"Communication"},
  {id:"outlook",name:"Outlook",group:"Communication"},
  {id:"gcal",name:"Google Calendar",group:"Productivity"},
  {id:"whatsapp",name:"WhatsApp",group:"Social"},
  {id:"instagram",name:"Instagram",group:"Social"},
  {id:"leadrat",name:"LeadRat CRM",group:"Business"},
  {id:"teamsaif",name:"TEAM SAIF",group:"Business"},
  {id:"drive",name:"Google Drive",group:"Storage"},
  {id:"supabase",name:"Supabase",group:"Storage"}
];

const money = n => "₹" + Number(n || 0).toLocaleString("en-IN");

function Glass({children,style}) {
  return <View style={[s.glass,style]}>
    <BlurView intensity={22} tint="dark" style={StyleSheet.absoluteFill}/>
    {children}
  </View>;
}

function Tag({children,color=C.cyan}) {
  return <View style={[s.tag,{borderColor:color+"77"}]}>
    <Text style={{color,fontSize:10,fontWeight:"900",letterSpacing:1}}>{children}</Text>
  </View>;
}

function Action({title,sub,onPress,color=C.cyan}) {
  return <TouchableOpacity onPress={onPress} style={s.action}>
    <View style={[s.dot,{backgroundColor:color}]}/>
    <View style={{flex:1}}>
      <Text style={s.actionTitle}>{title}</Text>
      <Text style={s.small}>{sub}</Text>
    </View>
    <Text style={{color,fontSize:22}}>›</Text>
  </TouchableOpacity>;
}

function Metric({label,value,color=C.cyan}) {
  return <View style={s.metricCard}>
    <Text style={s.small}>{label}</Text>
    <Text style={[s.metric,{color}]}>{value}</Text>
  </View>;
}

export default function App() {
  const [tab,setTab] = useState("HOME");
  const [plugins,setPlugins] = useState({});
  const [chat,setChat] = useState([
    {role:"jarvis",text:"Good day. SAIF JARVIS is online. What shall we work on?"}
  ]);
  const [draft,setDraft] = useState("");
  const [sending,setSending] = useState(false);
  const [listening,setListening] = useState(false);
  const [name,setName] = useState("Saifullah");

  const [tasks,setTasks] = useState([]);
  const [habits,setHabits] = useState([
    {id:"water",name:"Drink enough water",done:false},
    {id:"exercise",name:"Physical activity",done:false},
    {id:"reading",name:"Learning / Reading",done:false},
    {id:"planning",name:"Plan tomorrow",done:false}
  ]);
  const [expenses,setExpenses] = useState([]);
  const [income,setIncome] = useState("0");
  const [taskDraft,setTaskDraft] = useState("");
  const [expenseDraft,setExpenseDraft] = useState("");
  const [expenseAmount,setExpenseAmount] = useState("");
  const [loaded,setLoaded] = useState(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress",()=>{
      if(tab !== "HOME"){setTab("HOME");return true;}
      return false;
    });
    return () => sub.remove();
  },[tab]);

  useEffect(() => {
    (async()=>{
      try {
        const keys = [
          "jarvis.plugins","jarvis.name","jarvis.tasks",
          "jarvis.habits","jarvis.expenses","jarvis.income"
        ];
        const values = await AsyncStorage.multiGet(keys);
        const data = Object.fromEntries(values);
        if(data["jarvis.plugins"]) setPlugins(JSON.parse(data["jarvis.plugins"]));
        if(data["jarvis.name"]) setName(data["jarvis.name"]);
        if(data["jarvis.tasks"]) setTasks(JSON.parse(data["jarvis.tasks"]));
        if(data["jarvis.habits"]) setHabits(JSON.parse(data["jarvis.habits"]));
        if(data["jarvis.expenses"]) setExpenses(JSON.parse(data["jarvis.expenses"]));
        if(data["jarvis.income"]) setIncome(data["jarvis.income"]);
      } catch(e) {
        console.log("Storage load:",e);
      }
      setLoaded(true);
    })();
  },[]);

  const persist = async(key,value) => {
    try { await AsyncStorage.setItem(key,JSON.stringify(value)); }
    catch(e) { Alert.alert("Storage error","Could not save this information."); }
  };

  const togglePlugin = async(id,val) => {
    const next = {...plugins,[id]:val};
    setPlugins(next);
    await persist("jarvis.plugins",next);
  };

  const addTask = async() => {
    if(!taskDraft.trim()) return;
    const next = [{id:Date.now().toString(),title:taskDraft.trim(),done:false},...tasks];
    setTasks(next);
    setTaskDraft("");
    await persist("jarvis.tasks",next);
  };

  const toggleTask = async(id) => {
    const next = tasks.map(t=>t.id===id?{...t,done:!t.done}:t);
    setTasks(next);
    await persist("jarvis.tasks",next);
  };

  const removeTask = async(id) => {
    const next = tasks.filter(t=>t.id!==id);
    setTasks(next);
    await persist("jarvis.tasks",next);
  };

  const toggleHabit = async(id) => {
    const next = habits.map(h=>h.id===id?{...h,done:!h.done}:h);
    setHabits(next);
    await persist("jarvis.habits",next);
  };

  const addExpense = async() => {
    const amount = Number(expenseAmount);
    if(!expenseDraft.trim() || !amount || amount<=0) {
      Alert.alert("Invalid entry","Enter an expense description and valid amount.");
      return;
    }
    const next = [{
      id:Date.now().toString(),
      title:expenseDraft.trim(),
      amount,
      date:new Date().toLocaleDateString("en-IN")
    },...expenses];
    setExpenses(next);
    setExpenseDraft("");
    setExpenseAmount("");
    await persist("jarvis.expenses",next);
  };

  const say = text => Speech.speak(text,{
    language:/[\u0B80-\u0BFF]/.test(text)?"ta-IN":"en-IN",
    rate:0.96
  });

  useSpeechRecognitionEvent("result",event=>{
    const transcript = event.results?.[0]?.transcript;
    if(transcript) setDraft(transcript);
  });
  useSpeechRecognitionEvent("start",()=>setListening(true));
  useSpeechRecognitionEvent("end",()=>setListening(false));
  useSpeechRecognitionEvent("error",event=>{
    setListening(false);
    Alert.alert("Voice recognition",event.message||"Please try again.");
  });

  const startListening = async() => {
    try {
      if(listening){ExpoSpeechRecognitionModule.stop();return;}
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if(!permission.granted){
        Alert.alert("Microphone permission","Allow microphone access to use voice input.");
        return;
      }
      setDraft("");
      ExpoSpeechRecognitionModule.start({
        lang:"ta-IN",interimResults:true,continuous:false,maxAlternatives:1
      });
    } catch(e) {
      setListening(false);
      Alert.alert("Voice unavailable",e.message||"Check speech recognition settings.");
    }
  };

  const send = async() => {
    const msg = draft.trim();
    if(!msg || sending) return;

    const history = [
      ...chat.filter((m,i)=>!(i===0&&m.role==="jarvis")),
      {role:"you",text:msg}
    ].slice(-20);

    setChat(c=>[...c,{role:"you",text:msg}]);
    setDraft("");
    setSending(true);

    try {
      const response = await fetch(API_URL,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({messages:history})
      });
      const data = await response.json();
      if(!response.ok) throw new Error(data.error||"Request failed");
      setChat(c=>[...c,{role:"jarvis",text:data.reply||"Empty response."}]);
    } catch(e) {
      setChat(c=>[...c,{
        role:"jarvis",
        text:"I couldn't connect to Gemini: "+(e.message||"Please try again.")
      }]);
    } finally {
      setSending(false);
    }
  };

  const totalExpense = expenses.reduce((sum,e)=>sum+Number(e.amount||0),0);
  const completedTasks = tasks.filter(t=>t.done).length;
  const completedHabits = habits.filter(h=>h.done).length;

  const header = <View style={s.header}>
    <View>
      <Text style={s.brand}>SAIF <Text style={{color:C.cyan}}>JARVIS</Text></Text>
      <Text style={s.kicker}>PERSONAL INTELLIGENCE SYSTEM</Text>
    </View>
    <Tag color={C.green}>● ONLINE</Tag>
  </View>;

  const home = <ScrollView showsVerticalScrollIndicator={false}>
    <Glass style={s.hero}>
      <Text style={s.kicker}>WELCOME BACK</Text>
      <Text style={s.heroTitle}>{name.toUpperCase()}</Text>
      <Text style={s.heroSub}>Your life. Your business. One command centre.</Text>
      <View style={s.orbOuter}><Text style={{fontSize:39,color:C.cyan}}>✦</Text></View>
      <TouchableOpacity style={s.primary} onPress={()=>setTab("JARVIS")}>
        <Text style={s.primaryText}>✦  TALK TO JARVIS</Text>
      </TouchableOpacity>
    </Glass>

    <Text style={s.section}>TODAY AT A GLANCE</Text>
    <View style={s.metrics}>
      <Metric label="Tasks completed" value={`${completedTasks}/${tasks.length}`} color={C.green}/>
      <Metric label="Habits completed" value={`${completedHabits}/${habits.length}`} color={C.violet}/>
    </View>
    <View style={s.metrics}>
      <Metric label="Recorded expenses" value={money(totalExpense)} color={C.pink}/>
      <Metric label="Active plugins" value={`${Object.values(plugins).filter(Boolean).length}`} />
    </View>

    <Text style={s.section}>COMMAND DECK</Text>
    <Action title="Daily Life Tracker" sub="Tasks, habits and daily progress" onPress={()=>setTab("TRACKER")}/>
    <Action title="Money Cockpit" sub="Income, expenses and balance" color={C.green} onPress={()=>setTab("MONEY")}/>
    <Action title="Business Intelligence" sub="TEAM SAIF and sales workspace" color={C.violet} onPress={()=>setTab("BUSINESS")}/>
    <Action title="Plugin Hub" sub="Manage your integrations" color={C.pink} onPress={()=>setTab("PLUGINS")}/>
  </ScrollView>;

  const assistant = <View style={{flex:1}}>
    <Glass style={s.chatIntro}>
      <Tag>JARVIS CORE</Tag>
      <Text style={s.heroTitle}>At your command.</Text>
      <Text style={s.small}>Gemini intelligence with voice input and read aloud.</Text>
    </Glass>
    <ScrollView style={{flex:1}} contentContainerStyle={{gap:10,paddingVertical:12}}>
      {chat.map((m,i)=><View key={i} style={[
        s.bubble,m.role==="you"?s.userBubble:s.botBubble
      ]}>
        <Text style={{color:m.role==="you"?C.cyan:C.violet,fontSize:10,fontWeight:"900",marginBottom:5}}>
          {m.role==="you"?"YOU":"JARVIS"}
        </Text>
        <Text style={s.body}>{m.text}</Text>
        {m.role==="jarvis"&&<TouchableOpacity onPress={()=>say(m.text)}>
          <Text style={{color:C.cyan,marginTop:8}}>▶ READ ALOUD</Text>
        </TouchableOpacity>}
      </View>)}
      {sending&&<Text style={{color:C.cyan}}>JARVIS is thinking...</Text>}
    </ScrollView>
    <View style={s.composer}>
      <TextInput value={draft} onChangeText={setDraft}
        placeholder="Give Jarvis a command..."
        placeholderTextColor={C.muted} style={s.input}/>
      <TouchableOpacity onPress={startListening}
        style={[s.send,{backgroundColor:listening?C.pink:C.violet}]}>
        <Text style={s.sendText}>{listening?"■":"🎙"}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={send} style={s.send}>
        <Text style={s.sendText}>➤</Text>
      </TouchableOpacity>
    </View>
  </View>;

  const tracker = <ScrollView keyboardShouldPersistTaps="handled">
    <Glass style={s.pageHero}>
      <Tag>PERSONAL OPERATING SYSTEM</Tag>
      <Text style={s.heroTitle}>DAILY TRACKER</Text>
      <Text style={s.small}>Build consistency, one day at a time.</Text>
    </Glass>
    <Text style={s.section}>TASK MANAGER</Text>
    <View style={s.entryRow}>
      <TextInput value={taskDraft} onChangeText={setTaskDraft}
        placeholder="Add a task..." placeholderTextColor={C.muted} style={s.input}/>
      <TouchableOpacity onPress={addTask} style={s.addButton}><Text style={s.sendText}>+</Text></TouchableOpacity>
    </View>
    {tasks.length===0&&<Text style={s.note}>No tasks yet. Add your first priority above.</Text>}
    {tasks.map(t=><View key={t.id} style={s.listRow}>
      <TouchableOpacity onPress={()=>toggleTask(t.id)} style={{flex:1}}>
        <Text style={[s.body,t.done&&{textDecorationLine:"line-through",color:C.muted}]}>
          {t.done?"☑":"☐"}  {t.title}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={()=>removeTask(t.id)}>
        <Text style={{color:C.pink,padding:8}}>✕</Text>
      </TouchableOpacity>
    </View>)}

    <Text style={s.section}>DAILY HABITS</Text>
    <Glass>
      <Text style={s.metric}>{completedHabits} / {habits.length} completed</Text>
      {habits.map(h=><TouchableOpacity key={h.id} onPress={()=>toggleHabit(h.id)} style={s.listRow}>
        <Text style={s.body}>{h.done?"☑":"☐"}  {h.name}</Text>
        <Text style={{color:h.done?C.green:C.muted}}>{h.done?"DONE":"PENDING"}</Text>
      </TouchableOpacity>)}
    </Glass>
    <Text style={s.note}>Habit checkmarks are saved on this device. They currently do not reset automatically each day.</Text>
  </ScrollView>;

  const moneyScreen = <ScrollView keyboardShouldPersistTaps="handled">
    <Glass style={s.pageHero}>
      <Tag color={C.green}>PERSONAL FINANCE</Tag>
      <Text style={s.heroTitle}>MONEY COCKPIT</Text>
      <Text style={s.small}>Track the records you enter on this device.</Text>
    </Glass>
    <Text style={s.section}>FINANCIAL OVERVIEW</Text>
    <Glass>
      <Text style={s.small}>Monthly income (enter manually)</Text>
      <TextInput value={income} onChangeText={async v=>{
        setIncome(v);
        await AsyncStorage.setItem("jarvis.income",v);
      }} keyboardType="numeric" style={s.input}/>
      <View style={s.metrics}>
        <Metric label="Income" value={money(income)} color={C.green}/>
        <Metric label="Expenses" value={money(totalExpense)} color={C.pink}/>
      </View>
      <Text style={s.small}>Recorded balance</Text>
      <Text style={[s.heroTitle,{color:C.green}]}>{money(Number(income)-totalExpense)}</Text>
    </Glass>
    <Text style={s.section}>ADD EXPENSE</Text>
    <TextInput value={expenseDraft} onChangeText={setExpenseDraft}
      placeholder="Expense description" placeholderTextColor={C.muted} style={s.input}/>
    <TextInput value={expenseAmount} onChangeText={setExpenseAmount}
      placeholder="Amount in ₹" keyboardType="numeric"
      placeholderTextColor={C.muted} style={[s.input,{marginTop:8}]}/>
    <TouchableOpacity onPress={addExpense} style={[s.primary,{marginTop:10}]}>
      <Text style={s.primaryText}>+ SAVE EXPENSE</Text>
    </TouchableOpacity>
    <Text style={s.section}>RECENT EXPENSES</Text>
    {expenses.length===0&&<Text style={s.note}>No expenses recorded.</Text>}
    {expenses.map(e=><View key={e.id} style={s.listRow}>
      <View style={{flex:1}}>
        <Text style={s.body}>{e.title}</Text>
        <Text style={s.small}>{e.date}</Text>
      </View>
      <Text style={{color:C.pink,fontWeight:"900"}}>{money(e.amount)}</Text>
    </View>)}
    <Text style={s.note}>This is a manual tracker, not a bank-connected account or financial statement. Entries are stored locally.</Text>
  </ScrollView>;

  const business = <ScrollView>
    <Glass style={s.pageHero}>
      <Tag>BUSINESS INTELLIGENCE</Tag>
      <Text style={s.heroTitle}>TEAM SAIF HQ</Text>
      <Text style={s.small}>Your sales command centre.</Text>
    </Glass>
    <Action title="LeadRat CRM" sub="Leads, status, follow-ups and pipeline" onPress={()=>Alert.alert("LeadRat","Live access requires an authorized CRM connection.")}/>
    <Action title="Team performance" sub="RM productivity, calls, SV, F2F and EOD" color={C.violet} onPress={()=>Alert.alert("TEAM SAIF","Connect an authorized data source for live KPIs.")}/>
    <Action title="Revenue dashboard" sub="Brokerage, targets and achievement" color={C.green} onPress={()=>Alert.alert("Revenue","Live revenue requires a connected data source.")}/>
    <Text style={s.note}>No fabricated business figures are displayed.</Text>
  </ScrollView>;

  const pluginHub = <ScrollView>
    <Glass style={s.pageHero}>
      <Tag>INTEGRATION MARKET</Tag>
      <Text style={s.heroTitle}>PLUGIN HUB</Text>
      <Text style={s.small}>Manage local preferences for planned integrations.</Text>
    </Glass>
    {["AI","Communication","Social","Business","Productivity","Storage"].map(group=><View key={group}>
      <Text style={s.section}>{group.toUpperCase()}</Text>
      {PLUGINS.filter(p=>p.group===group).map(p=><Glass key={p.id} style={s.plugin}>
        <View style={{flex:1}}>
          <Text style={s.actionTitle}>{p.name}</Text>
          <Text style={s.small}>{plugins[p.id]?"ENABLED LOCALLY":"NOT CONNECTED"}</Text>
        </View>
        <Switch value={!!plugins[p.id]} onValueChange={v=>togglePlugin(p.id,v)}
          trackColor={{false:"#35415B",true:"#256B78"}}
          thumbColor={plugins[p.id]?C.cyan:"#D4D9E5"}/>
      </Glass>)}
    </View>)}
    <Text style={s.note}>Switches do not authenticate accounts. Live integrations require official API access and secure backend configuration.</Text>
  </ScrollView>;

  const screens = {
    HOME:home,JARVIS:assistant,TRACKER:tracker,
    MONEY:moneyScreen,BUSINESS:business,PLUGINS:pluginHub
  };

  return <LinearGradient colors={["#070B16","#10152B","#090D1C"]} style={{flex:1}}>
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content"/>
      {header}
      <View style={{flex:1}}>{screens[tab]}</View>
      <View style={s.nav}>
        {[
          ["HOME","⌂"],["JARVIS","✦"],["TRACKER","◷"],
          ["MONEY","₹"],["BUSINESS","◈"],["PLUGINS","▦"]
        ].map(([key,icon])=><TouchableOpacity key={key}
          onPress={()=>setTab(key)} style={s.navItem}>
          <Text style={{fontSize:18,color:tab===key?C.cyan:C.muted}}>{icon}</Text>
          <Text style={{fontSize:8,color:tab===key?C.cyan:C.muted,fontWeight:"900"}}>{key}</Text>
        </TouchableOpacity>)}
      </View>
    </SafeAreaView>
  </LinearGradient>;
}

const s = StyleSheet.create({
  safe:{flex:1,paddingHorizontal:15,paddingTop:6},
  header:{height:58,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  brand:{fontSize:21,fontWeight:"900",color:C.text,letterSpacing:2},
  kicker:{fontSize:9,color:C.muted,letterSpacing:2,marginTop:3},
  glass:{backgroundColor:"rgba(20,30,55,0.82)",borderWidth:1,borderColor:C.border,borderRadius:20,padding:15,overflow:"hidden",marginBottom:12},
  hero:{alignItems:"center",paddingVertical:22,marginTop:8},
  heroTitle:{fontSize:25,color:C.text,fontWeight:"900",letterSpacing:1,marginTop:8},
  heroSub:{fontSize:12,color:C.muted,marginTop:6,textAlign:"center"},
  orbOuter:{width:100,height:100,borderRadius:50,borderWidth:1,borderColor:C.cyan,alignItems:"center",justifyContent:"center",margin:18,backgroundColor:"#152B46"},
  primary:{backgroundColor:C.cyan,paddingVertical:14,paddingHorizontal:20,borderRadius:14,alignItems:"center"},
  primaryText:{color:C.bg,fontWeight:"900",letterSpacing:1},
  tag:{borderWidth:1,borderRadius:20,paddingHorizontal:9,paddingVertical:5,alignSelf:"flex-start"},
  section:{fontSize:11,color:C.cyan,fontWeight:"900",letterSpacing:2,marginTop:12,marginBottom:10},
  small:{fontSize:11,color:C.muted,lineHeight:17},
  note:{fontSize:10,color:C.muted,lineHeight:16,marginVertical:12},
  metrics:{flexDirection:"row",gap:9,marginBottom:9},
  metricCard:{flex:1,backgroundColor:"rgba(22,32,58,.85)",borderWidth:1,borderColor:C.border,borderRadius:15,padding:12},
  metric:{fontSize:18,color:C.green,fontWeight:"900",marginTop:5},
  action:{flexDirection:"row",alignItems:"center",gap:12,padding:15,backgroundColor:"rgba(20,30,55,.7)",borderWidth:1,borderColor:C.border,borderRadius:16,marginBottom:9},
  dot:{width:8,height:8,borderRadius:5},
  actionTitle:{fontSize:13,color:C.text,fontWeight:"800",marginBottom:3},
  pageHero:{marginTop:9,paddingVertical:19},
  plugin:{flexDirection:"row",alignItems:"center",padding:13,marginBottom:8},
  chatIntro:{marginTop:8},
  bubble:{padding:13,borderRadius:16,borderWidth:1,maxWidth:"93%"},
  userBubble:{alignSelf:"flex-end",backgroundColor:"rgba(30,90,115,.35)",borderColor:"rgba(88,230,255,.3)"},
  botBubble:{alignSelf:"flex-start",backgroundColor:"rgba(42,35,80,.42)",borderColor:"rgba(167,139,250,.3)"},
  body:{fontSize:13,color:C.text,lineHeight:19},
  composer:{flexDirection:"row",gap:7,alignItems:"center",paddingVertical:8},
  input:{flex:1,backgroundColor:"#151D34",borderWidth:1,borderColor:C.border,borderRadius:14,paddingHorizontal:13,paddingVertical:11,color:C.text,minHeight:47},
  send:{width:46,height:46,borderRadius:14,backgroundColor:C.cyan,alignItems:"center",justifyContent:"center"},
  sendText:{color:C.bg,fontWeight:"900",fontSize:17},
  nav:{height:60,borderTopWidth:1,borderTopColor:C.border,flexDirection:"row",justifyContent:"space-around",alignItems:"center"},
  navItem:{alignItems:"center",gap:3,flex:1},
  entryRow:{flexDirection:"row",gap:8,alignItems:"center"},
  addButton:{width:48,height:47,borderRadius:14,backgroundColor:C.violet,alignItems:"center",justifyContent:"center"},
  listRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingVertical:12,borderBottomWidth:1,borderBottomColor:"rgba(255,255,255,.07)"}
});
