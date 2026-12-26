"""Captura as telas do app (versão web) com dados fictícios. Uso: python3 capturar.py  (servidor em :5300 servindo /tmp/exp-web)."""
import re, sys, os
sys.path.insert(0,os.path.dirname(__file__))
import demo
from playwright.sync_api import sync_playwright
OUT="/tmp/telas"; os.makedirs(OUT,exist_ok=True)
BG={"dark":"#060a1f","light":"#eef2fb"}
CSS="html,body{background:%s !important} #root{padding-top:58px !important;padding-bottom:26px !important;box-sizing:border-box !important;height:100vh !important}"
def sessao(p,esq):
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":393,"height":852},device_scale_factor=3,color_scheme=esq)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)[:200])); pg.route("http://mock.test/**",demo.handler); pg.route("https://economia.awesomeapi.com.br/**",lambda r: r.fulfill(json={"USDBRL":{"bid":"5.6500"}}))
    pg.goto("http://127.0.0.1:5300/"); pg.wait_for_timeout(2500)
    pg.locator("input").nth(0).fill("demo@nuvyo.app"); pg.locator("input").nth(1).fill("senhademo123")
    pg.get_by_role("button",name=re.compile("Entrar")).first.click(); pg.wait_for_timeout(3500)
    pg.add_style_tag(content=CSS%BG[esq]); pg.wait_for_timeout(500)
    return b,pg,errs
def tab(pg,nome): pg.get_by_text(nome,exact=True).last.click(); pg.wait_for_timeout(1500)
def shot(pg,nome,esq): pg.wait_for_timeout(600); pg.screenshot(path=f"{OUT}/{nome}_{esq}.png"); print("ok",nome,esq)
with sync_playwright() as p:
    for esq in ("dark","light"):
        b,pg,errs=sessao(p,esq)
        shot(pg,"patrimonio",esq)
        tab(pg,"Ativos"); shot(pg,"ativos",esq)
        if esq=="dark":
            tab(pg,"Lançar"); pg.mouse.move(200,500); pg.mouse.wheel(0,500); pg.wait_for_timeout(600); shot(pg,"lancar",esq)
            tab(pg,"Renda"); shot(pg,"renda",esq)
            tab(pg,"Mais"); pg.get_by_text("Metas").last.click(); pg.wait_for_timeout(1500); shot(pg,"metas",esq)
            pg.go_back(); pg.wait_for_timeout(800)
            pg.get_by_text("Favoritos").last.click(); pg.wait_for_timeout(1500)
            pg.get_by_text("Dividendos",exact=True).last.click(); pg.wait_for_timeout(1200); shot(pg,"favoritos",esq)
            pg.go_back(); pg.wait_for_timeout(800)
            pg.get_by_text("Comparar").last.click(); pg.wait_for_timeout(1500)
            for t in ("ITUB4","WEGE3","VALE3"): pg.get_by_role("checkbox",name=re.compile(t)).last.click()
            pg.get_by_text("Comparar 3").last.click(); pg.wait_for_timeout(2500)
            pg.mouse.move(200,500); pg.mouse.wheel(0,690); pg.wait_for_timeout(600); shot(pg,"comparar",esq)
        print("ERRS",esq,errs); b.close()
