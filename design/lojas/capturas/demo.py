"""Dados FICTÍCIOS para as capturas das lojas (nunca use dados reais) e servidor de teste do Supabase/Netlify."""
import json, re, base64, datetime, math, random
def b64(d): return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
JWT=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":"u1","aal":"aal1","exp":9999999999,"role":"authenticated"})+".sig"
USD=5.65
random.seed(7)
PESSOAS=[{"id":"p1","nome":"Carlos","entra_na_familia":True,"ordem":1},{"id":"p2","nome":"Mariana","entra_na_familia":True,"ordem":2},{"id":"p3","nome":"Pedro","entra_na_familia":True,"ordem":3}]
INST=[{"id":"i1","nome":"Banco Aurora","tipo":"banco","pais":"BR","ativa":True},{"id":"i2","nome":"Corretora Horizonte","tipo":"corretora","pais":"BR","ativa":True},
      {"id":"i3","nome":"Global Invest","tipo":"corretora","pais":"US","ativa":True},{"id":"i4","nome":"CriptoBR","tipo":"exchange","pais":"BR","ativa":True}]
# saldos de dezembro (valor, moeda) por pessoa/instituição; meses anteriores crescem até aqui
DEZ=[("p1","i1",68500,"BRL"),("p1","i2",142300,"BRL"),("p1","i3",21800,"USD"),("p2","i1",41200,"BRL"),("p2","i2",58900,"BRL"),("p2","i3",9400,"USD"),("p2","i4",12600,"BRL"),("p3","i1",9800,"BRL")]
FAT={"2026-07-01":.885,"2026-08-01":.915,"2026-09-01":.935,"2026-10-01":.955,"2026-11-01":.978,"2026-12-01":1.0}
SALDOS=[]
for m,f in FAT.items():
    for k,(p,i,v,mo) in enumerate(DEZ):
        j=1+((k*7+int(m[5:7]))%5-2)*0.006
        SALDOS.append({"id":f"s{len(SALDOS)}","pessoa_id":p,"instituicao_id":i,"mes":m,"valor":round(v*f*j),"moeda":mo,"cambio_usd_brl":USD,"observacao":None})
# ativos: (id, ticker, nome, classe, moeda, simbolo, preço, variação%)
ATV=[("a1","PETR4","Petrobras PN","acao","BRL","PETR4.SA",38.9,2.1),("a2","VALE3","Vale ON","acao","BRL","VALE3.SA",66.4,-0.8),
 ("a3","ITUB4","Itaú Unibanco PN","acao","BRL","ITUB4.SA",34.2,1.3),("a4","WEGE3","WEG ON","acao","BRL","WEGE3.SA",41.8,0.6),
 ("a5","HGLG11","CSHG Logística","fii","BRL","HGLG11.SA",162.0,0.4),("a6","MXRF11","Maxi Renda","fii","BRL","MXRF11.SA",10.4,-0.2),
 ("a7","IVVB11","iShares S&P 500","etf","BRL","IVVB11.SA",336.0,0.9),("a8","AAPL","Apple","stock","USD","AAPL",191.2,-0.4),
 ("a9","MSFT","Microsoft","stock","USD","MSFT",420.0,1.1),("a10","VOO","Vanguard S&P 500","etf_ext","USD","VOO",520.0,0.7),
 ("a11","O","Realty Income","reit","USD","O",57.0,0.3),("a12","BTC","Bitcoin","cripto","USD","BTC-USD",96000.0,-1.6),
 ("a13","TESOURO","Tesouro Selic 2029","tesouro","BRL","MANUAL",31850.0,0),("a14","CDB","CDB Banco Aurora","renda_fixa","BRL","MANUAL",12480.0,0)]
ATIVOS=[{"id":a[0],"ticker":a[1],"nome":a[2],"classe":a[3],"moeda":a[4],"simbolo_cotacao":a[5],"ativo":True} for a in ATV]
POS=[("p1","a1",400,29.8),("p1","a2",300,62),("p1","a3",700,28.5),("p1","a4",250,36),("p1","a5",120,158),("p1","a6",1500,10.1),("p1","a7",90,290),
     ("p1","a8",25,150),("p1","a9",12,330),("p1","a10",18,410),("p1","a13",1,30000),
     ("p2","a3",500,30),("p2","a5",60,150),("p2","a6",2000,10.2),("p2","a11",100,55),("p2","a12",0.05,70000),("p2","a14",1,12000),("p2","a10",8,450),("p3","a7",30,300)]
POSICOES=[{"id":f"x{n}","pessoa_id":p,"ativo_id":a,"quantidade":q,"preco_medio":pm} for n,(p,a,q,pm) in enumerate(POS)]
COT=[{"ativo_id":a[0],"data":"2026-12-23","preco":a[6],"fonte":"manual" if a[5]=="MANUAL" else "yahoo"} for a in ATV]
def prov(p,a,m,t,v,mo): return {"id":f"v{random.random()}","pessoa_id":p,"ativo_id":a,"mes":m,"tipo":t,"valor":v,"moeda":mo,"cambio_usd_brl":USD,"observacao":None}
PROV=[]
vals={1:1480,2:1620,3:2310,4:1790,5:2050,6:2480,7:1930,8:2210,9:2640,10:2380,11:2760,12:3120}
for mes,tot in vals.items():
    m=f"2026-{mes:02d}-01"
    PROV+= [prov("p1","a5",m,"rendimento",round(tot*.22),"BRL"),prov("p2","a6",m,"rendimento",round(tot*.12),"BRL")]
    if mes%3==0: PROV+= [prov("p1","a3",m,"jcp",round(tot*.30),"BRL"),prov("p1","a1",m,"dividendo",round(tot*.20),"BRL")]
    else: PROV+= [prov("p2","a3",m,"dividendo",round(tot*.18),"BRL")]
    PROV.append(prov("p2","a11",m,"dividendo",round(tot*.14/USD,2),"USD"))
    if mes%3!=0: PROV.append(prov("p1","a2",m,"dividendo",round(tot*.20),"BRL"))
META=[{"id":"g1","tipo":"patrimonio","nome":"Primeiro milhão","pessoa_id":None,"ativo_id":None,"classe":None,"alvo_valor":1000000,"alvo_quantidade":None,"moeda_alvo":"BRL","prazo":"2031-06-01"},
 {"id":"g2","tipo":"moeda","nome":"Reserva em dólar","pessoa_id":None,"ativo_id":None,"classe":None,"alvo_valor":40000,"alvo_quantidade":None,"moeda_alvo":"USD","prazo":"2028-06-01"},
 {"id":"g3","tipo":"classe","nome":"Renda mensal com FIIs","pessoa_id":None,"ativo_id":None,"classe":"fii","alvo_valor":100000,"alvo_quantidade":None,"moeda_alvo":"BRL","prazo":None},
 {"id":"g4","tipo":"ativo","nome":None,"pessoa_id":None,"ativo_id":"a3","classe":None,"alvo_valor":None,"alvo_quantidade":2000,"moeda_alvo":"BRL","prazo":None}]
FAV=["a3","a4","a2","a5","a8","a9","a10","a11"]
GRUPOS=[{"id":"gr1","nome":"Dividendos","ordem":0},{"id":"gr2","nome":"Para comprar","ordem":1}]
GA=[("gr1","a3",0),("gr1","a2",1),("gr1","a5",2),("gr1","a11",3),("gr2","a4",0),("gr2","a9",1),("gr2","a10",2)]
DB={"pessoas":PESSOAS,"instituicoes":INST,"saldos":SALDOS,"ativos":ATIVOS,"posicoes":POSICOES,"cotacoes_ultimas":COT,"proventos":PROV,
    "favoritos":[{"ativo_id":a,"ordem":i} for i,a in enumerate(FAV)],"metas":META,"grupos_favoritos":GRUPOS,
    "grupo_ativos":[{"grupo_id":g,"ativo_id":a,"ordem":o} for g,a,o in GA],"cambio":[{"data":"2026-12-23","taxa":USD,"fonte":"demo"}]}
def serie7(p,v):
    out=[];x=p/(1+v/100)*0.985
    for i in range(7): x=x+(p-x)*(0.35+0.1*i/6)+ (random.random()-.5)*p*0.008; out.append(round(x,2))
    out[-1]=p; return out
def serie52(base,drift,seed):
    r=random.Random(seed); d0=datetime.date(2025,12,24); out=[]
    for i in range(0,365,7):
        dd=d0+datetime.timedelta(days=i); out.append({"d":dd.isoformat(),"v":round(base*(1+drift*i/365+0.035*math.sin(i/37+seed)+(r.random()-.5)*0.02),2)})
    return out
def handler(route, req):
    u=req.url
    if "/auth/v1/token" in u:
        return route.fulfill(json={"access_token":JWT,"token_type":"bearer","expires_in":3600,"expires_at":9999999999,"refresh_token":"r","user":{"id":"u1","email":"demo@nuvyo.app","aud":"authenticated","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01"}})
    if "/auth/v1/factors" in u or "/auth/v1/user" in u:
        return route.fulfill(json={"id":"u1","email":"demo@nuvyo.app","aud":"authenticated","factors":[],"app_metadata":{},"user_metadata":{},"created_at":"2026-01-01"})
    m=re.search(r"/rest/v1/(\w+)",u)
    if m:
        t=m.group(1)
        if req.method!="GET": return route.fulfill(status=201,json={"id":"novo1"} if "object" in req.headers.get("accept","") else [])
        data=DB.get(t,[])
        if "object" in req.headers.get("accept",""): data=data[0] if data else {}
        return route.fulfill(json=data)
    if "functions/cotacao" in u:
        return route.fulfill(json={"cotacoes":{a[5]:{"preco":a[6],"anterior":round(a[6]/(1+a[7]/100),2),"variacaoPct":a[7],"moeda":a[4],"hora":None,"serie":serie7(a[6],a[7])} for a in ATV if a[5]!="MANUAL"}})
    if "functions/comparar" in u:
        q=re.search(r"[?&]i=([^&]+)",u).group(1); from urllib.parse import unquote; itens=[x.split("|")[0] for x in unquote(q).split(",")]
        info={a[5]:a for a in ATV}; ex={"ITUB4.SA":(30.1,0.19,{"pl":9.1,"pvp":1.9,"dy":6.2,"roe":21.0}),"WEGE3.SA":(33.0,0.27,{"pl":28.4,"pvp":8.1,"dy":1.6,"roe":29.0}),"VALE3.SA":(60.0,0.11,{"pl":6.3,"pvp":1.4,"dy":8.9,"roe":19.0})}
        out={}
        for s in itens:
            base,dr,ind=ex.get(s,(100,0.1,{"pl":15,"pvp":2,"dy":3,"roe":15})); a=info.get(s); p=a[6] if a else base*(1+dr)
            out[s]={"desempenho":{"preco":p,"moeda":"BRL","serie":serie52(base,dr,len(s)),"ret1m":round(dr*8,1),"ret6m":round(dr*50,1),"ret12m":round(dr*100,1),"retAno":round(dr*96,1),"min52":round(base*.9,2),"max52":round(p*1.06,2),"vol":round(18+dr*40,1)},"fundamentos":{"fonte":"Fundamentus","indicadores":ind}}
        return route.fulfill(json={"itens":out})
    if "functions/buscar" in u: return route.fulfill(json={"resultados":[]})
    if "functions/noticias" in u: return route.fulfill(json={"noticias":[]})
    if "mock.test" in u: return route.fulfill(json={})
    route.continue_()
