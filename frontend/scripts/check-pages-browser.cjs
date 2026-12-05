const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE);
const assert = require("node:assert/strict");
const base = process.env.PAGES_URL;
const commit = process.env.GITHUB_SHA;

async function assertPageWidth(page) {
  const width = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.scrollingElement.scrollWidth,
  }));
  assert.ok(width.document <= width.viewport + 1, `${page.url()} overflows: ${JSON.stringify(width)}`);
}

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
    await assertPageWidth(page);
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
    await page.goto(base.replace(/\/$/,"") + "/about/", {waitUntil:"domcontentloaded",timeout:45000});
    assert.equal(await page.locator('meta[name="pages-commit"]').getAttribute("content"),commit,"Wrong about version");
    const aboutHeader = page.locator("header[data-covered]");
    assert.equal(await aboutHeader.count(),1);
    assert.deepEqual(await aboutHeader.getByRole("navigation",{name:"Main navigation"}).getByRole("link").allTextContents(),["About","Work","Portfolio","Blog"]);
    assert.equal(await aboutHeader.getByRole("link",{name:"About",exact:true}).getAttribute("aria-current"),"page");
    assert.equal(await page.getByRole("heading",{name:"How I work.",exact:true}).count(),1);
    const principles = page.locator('section[aria-labelledby="approach-heading"] ol');
    assert.equal(await principles.locator("li").count(),4);
    assert.equal(await principles.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),viewport.width<768?1:2);
    assert.equal(await page.locator("main").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(255, 255, 255)");
    assert.equal(await page.locator("footer#footer").count(),1);
    await assertPageWidth(page);
    console.log(name,"about page and shared navigation verified");
    await page.goto(base.replace(/\/$/,"") + "/blog/", {waitUntil:"domcontentloaded",timeout:45000});
    assert.equal(await page.locator('meta[name="pages-commit"]').getAttribute("content"),commit,"Wrong blog version");
    assert.equal(await page.getByRole("heading",{name:"Blog",exact:true}).count(),1);
    const rows = page.getByRole("list",{name:"Blog posts"}).getByRole("link");
    assert.ok(await rows.count()>0,"Blog must display published posts");
    const categories = page.getByRole("navigation",{name:"Blog categories"});
    assert.equal(await categories.getByRole("button",{name:"All",exact:true}).getAttribute("aria-pressed"),"true");
    const firstLink = await rows.first().getAttribute("href");
    assert.ok(firstLink.startsWith("/riachoi_services/blog/"), firstLink);
    const blogHeader = page.locator("header[data-covered]");
    assert.equal(await blogHeader.getAttribute("data-covered"),"false");
    assert.equal(await blogHeader.evaluate(h=>getComputedStyle(h).position),"fixed");
    await assertPageWidth(page);
    await page.goto(new URL(firstLink,page.url()).href,{waitUntil:"domcontentloaded",timeout:45000});
    assert.equal(await page.locator('meta[name="pages-commit"]').getAttribute("content"),commit,"Wrong article version");
    assert.ok(await page.locator("article h1").count()>0,"Article content is missing");
    assert.equal(await page.locator("article #subscribe").count(),0,"Article subscribe card should be removed");
    await assertPageWidth(page);
    const tocLinks = page.getByRole("navigation", {name:"Article headings"}).getByRole("link");
    if (await tocLinks.count()) {
      await page.waitForSelector('nav[aria-label="Article headings"][data-ready="true"]');
      await page.evaluate(() => document.fonts.ready);
      const targets = await tocLinks.evaluateAll(links => links.map(link => {
        const id = decodeURIComponent(link.hash.slice(1));
        return { id, exists: !!document.getElementById(id), color: getComputedStyle(link).color, active: link.getAttribute("aria-current") === "location" };
      }));
      for (const target of targets) {
        assert.ok(target.exists, "Missing article heading: " + target.id);
        assert.equal(target.color, target.active ? "rgb(17, 17, 17)" : "rgb(102, 102, 102)");
      }
      const last = targets.at(-1);
      await tocLinks.last().click();
      await page.waitForFunction(id => decodeURIComponent(location.hash.slice(1)) === id, last.id);
      try {
        await page.waitForFunction(id => {
          const target = document.getElementById(id);
          const rect = target.getBoundingClientRect();
          return rect.top >= 0 && rect.top < innerHeight;
        }, last.id, {timeout:10000});
      } catch (error) {
        console.error("Article heading navigation failed", name, {blockCss, id:last.id}, await page.evaluate(id => ({
          scrollY, innerHeight, top:document.getElementById(id)?.getBoundingClientRect().top,
          scrollHeight:document.documentElement.scrollHeight, hash:location.hash
        }),last.id));
        throw error;
      }
      await page.waitForFunction(id => {
        const links = [...document.querySelectorAll('nav[aria-label="Article headings"] a')];
        const active = links.filter(link => link.getAttribute("aria-current") === "location");
        return active.length === 1 && decodeURIComponent(active[0].hash.slice(1)) === id &&
          links.every(link => getComputedStyle(link).color === (link === active[0] ? "rgb(17, 17, 17)" : "rgb(102, 102, 102)"));
      }, last.id);
      await page.evaluate(() => window.scrollTo({top:0,behavior:"instant"}));
      await page.waitForFunction(() => !document.querySelector('nav[aria-label="Article headings"] [aria-current="location"]'));
    }
    console.log(name,"blog index and article verified");
    if (!blockCss) {
      for (const path of ["about/systems-and-technical-documents/", "work/", "portfolio/"]) {
        const url = base.replace(/\/$/, "") + "/" + path;
        const response = await page.goto(url, {waitUntil:"domcontentloaded", timeout:45000});
        assert.ok(response?.ok(), `Could not load ${url}`);
        await assertPageWidth(page);
      }
      console.log(name,"technical documents, Work and Portfolio fit the viewport");
    }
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
