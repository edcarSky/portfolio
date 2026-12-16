const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const BASE = process.env.PORTFOLIO_URL || "https://edcarsky.github.io/portfolio/";
async function enterPortfolio(page){
  await page.goto(new URL("?chat-check="+Date.now(),BASE).href,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector("#aiDemoToggle")||document.querySelector("#notice #accept"),{},{timeout:30000});
  if(await page.locator("#notice #accept").isVisible()){await page.locator("#notice #accept").click();await page.locator("#aiDemoToggle").waitFor({state:"visible",timeout:30000});}
  if(await page.locator("#rejectAnalytics").isVisible())await page.locator("#rejectAnalytics").click();
}
async function ask(page,question,expected,{api=false}={}){
  const input=page.locator("#aiChatInput"), send=page.locator("#aiChatSend"), bot=page.locator("#aiChatMessages .ai-chat-bubble.bot");
  const before=await bot.count(), start=Date.now();
  await input.fill(question);
  await send.click();
  await bot.nth(before).waitFor({state:"visible",timeout:20000});
  await page.waitForFunction(()=>!document.querySelector("#aiChatSend").disabled,{},{timeout:20000});
  const answer=await bot.last().innerText();
  assert.match(answer,expected);
  assert.doesNotMatch(answer,/keep the conversation respectful|temporarily unavailable|took too long/i);
  console.log("PASS",question,Date.now()-start+"ms");
  if(!api)assert.ok(Date.now()-start<5000,"Public FAQ should be responsive");
  return bot.last();
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await enterPortfolio(page);
  await page.locator("#aiDemoToggle").click();
  assert.ok(await page.locator("#aiDemoPanel").isVisible());
  await ask(page,"Hi",/assistant/i);
  let bubble=await ask(page,"I am hiring for an inventory coordinator. What evidence in Edcar’s career would support his suitability for this role?",/inventory records/i);
  assert.match(await bubble.locator("a").first().getAttribute("href"),/role-campus-net-cafe/);
  await page.locator("#chatIdentity").click();
  await page.locator("#chatName").fill("Portfolio Test");
  await page.locator("#chatNameForm button").click();
  bubble=await ask(page,"Tell me about Edcar’s background in claims support.",/MediVisa/i);
  assert.match(await bubble.locator("a").first().getAttribute("href"),/role-medivisa/);
  await ask(page,"Ano ang AA+ Programs?",/Ang AA\+.*analytics/i);
  await ask(page,"Kumusta, anong trabaho niya sa Riyadh?",/Sa Riyadh/i);
  await ask(page,"Compare the responsibilities Edcar held at Afras and Dar Al Arkan, highlighting one difference.",/Afras.*Dar Al Arkan|Dar Al Arkan.*Afras/is,{api:true});
  await ask(page,"What is the capital of France?",/portfolio|edcarSky/i,{api:true});
  await page.locator("#aiChatMaximize").click();
  assert.ok(await page.locator("#aiDemoPanel").evaluate(e=>e.classList.contains("ai-expanded")));
  await page.locator("#aiChatClose").click();
  assert.ok(await page.locator("#aiDemoPanel").isHidden());
  await page.locator("#aiDemoToggle").click();
  assert.ok(await page.locator("#aiChatMessages .ai-chat-bubble").count()>=10);
  const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await enterPortfolio(phone);
  await phone.locator("#aiDemoToggle").click();
  const rect=await phone.locator("#aiDemoPanel").evaluate(e=>({r:e.getBoundingClientRect().toJSON(),w:innerWidth,h:innerHeight,input:document.querySelector("#aiChatInput").getBoundingClientRect().toJSON()}));
  assert.ok(rect.r.left>=-1&&rect.r.right<=rect.w+1&&rect.r.top>=-1&&rect.r.bottom<=rect.h+1);
  assert.ok(rect.input.bottom<=rect.h+1&&rect.input.height>0);
  await ask(phone,"Saan ko makikita ang CV?",/CV|Professional Documents/i);
  console.log("PASS mobile chat bounds and send");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
