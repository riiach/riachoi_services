const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE);
const assert = require("node:assert/strict");
const base = process.env.PAGES_URL;
const commit = process.env.GITHUB_SHA;

async function verify(type, name, viewport, blockCss) {
  const browser = await type.launch({headless:true});
  try {
    const context = await browser.newContext({viewport, isMobile:viewport.width<768, hasTouch:viewport.width<768});
    const page = await context.newPage();
    if (blockCss) {
      await page.route("**/*", route => route.request().resourceType() === "stylesheet" ? route.abort() : route.continue());
    }
    await page.goto(base, {waitUntil:"domcontentloaded",timeout:45000});
    await page.waitForSelector("header[data-covered]",{state:"attached"});
    assert.equal(await page.locator('meta[name="pages-commit"]').getAttribute("content"),commit,"Wrong HTML version");
    const result = await page.locator("header[data-covered]").evaluate(header => {
      const nav = header.querySelector("nav");
      const icon = header.querySelector("svg");
      const style = getComputedStyle(header);
      return {
        position:style.position,
        display:style.display,
        navDisplay:getComputedStyle(nav).display,
        iconWidth:icon.getBoundingClientRect().width,
        background:style.backgroundColor,
        inlineStyles:document.querySelectorAll("style[data-pages-inline-css]").length
      };
    });
    assert.equal(result.position,"fixed",JSON.stringify(result));
    assert.equal(result.display,"grid",JSON.stringify(result));
    assert.equal(result.navDisplay,"flex",JSON.stringify(result));
    assert.ok(result.iconWidth >= 10 && result.iconWidth <= 24,JSON.stringify(result));
    assert.ok(result.inlineStyles>0,JSON.stringify(result));
    const contact = await page.locator("#contact").evaluate(section => {
      const stage = section.firstElementChild;
      const outer = section.getBoundingClientRect();
      const inner = stage.getBoundingClientRect();
      const style = getComputedStyle(section);
      const footer = document.getElementById("footer");
      const footerRect = footer.getBoundingClientRect();
      const footerStyle = getComputedStyle(footer);
      const pile = footer.querySelector("canvas")?.parentElement;
      return {
        viewport:document.documentElement.clientWidth,
        sectionWidth:outer.width, sectionLeft:outer.left,
        stageWidth:inner.width, stageLeft:inner.left,
        sectionHeight:outer.height, stageHeight:inner.height,
        image:style.backgroundImage, size:style.backgroundSize,
        positionY:style.backgroundPositionY,
        footerGap:footerRect.top-outer.bottom,
        footerMargin:parseFloat(footerStyle.marginTop),
        footerBackground:footerStyle.backgroundColor,
        footerImage:footerStyle.backgroundImage,
        footerArt:!!pile
      };
    });
    assert.ok(Math.abs(contact.sectionWidth-contact.viewport)<=2 && Math.abs(contact.sectionLeft)<=2, JSON.stringify(contact));
    assert.ok(contact.stageWidth > 0 && contact.stageWidth <= Math.min(760,contact.sectionWidth) && Math.abs(contact.stageLeft - (contact.sectionWidth-contact.stageWidth)/2)<=2, JSON.stringify(contact));
    assert.ok(contact.image.includes("/contact-ribbons.jpg") && contact.image.includes("linear-gradient") && contact.size.split(",").at(-1).trim()==="cover" && contact.positionY.split(",").at(-1).trim()==="0%", JSON.stringify(contact));
    assert.equal(contact.footerBackground,"rgb(255, 255, 255)",JSON.stringify(contact));
    assert.equal(contact.footerImage,"none",JSON.stringify(contact));
    assert.equal(contact.footerArt,false,JSON.stringify(contact));
    if (viewport.width>=768) {
      assert.ok(contact.footerMargin<0 && contact.footerGap<=144 && contact.footerGap>=-100, JSON.stringify(contact));
    }
    assert.ok(Math.abs(contact.sectionHeight - viewport.height)<=2, JSON.stringify(contact));
    console.log("Full-width contact background",JSON.stringify(contact));
    console.log(name, blockCss?"external CSS blocked":"normal", JSON.stringify(result));
    await context.close();
  } finally { await browser.close(); }
}

(async()=>{
  for (const [type,name,viewport] of [
    [chromium,"Desktop Chromium",{width:1440,height:900}],
    [webkit,"Mobile WebKit",{width:390,height:844}]
  ]) {
    await verify(type,name,viewport,false);
    await verify(type,name,viewport,true);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
