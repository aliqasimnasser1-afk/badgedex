<div dir="rtl">

# Badgedex

**ألبوم شارات GitHub.** اكتب اسم أي مستخدم في GitHub، وشوف شاراته على شكل ألبوم ملصقات وكم باقي له على الشارة الجاية.

**[جرّب الموقع](https://badgedex.vercel.app)**

## وش يسوي

- يحسب تقدمك في **Pull Shark** و**Starstruck** لكل المستويات
- يبحث عن نشاط يطابق شروط **YOLO** و**Quickdraw**
- يخليك تعلّم بنفسك **Pair Extraordinaire** و**Galaxy Brain** و**Public Sponsor**
- يشرح لك كيف تجيب كل شارة
- ينزّل لك ألبومك كصورة جاهزة للنشر
- يعطيك رابط تشاركه لألبومك، مثل `?u=username`

ما يحتاج تسجيل دخول ولا توكن، واللي تعلّمه ينحفظ في متصفحك فقط.

## التشغيل على جهازك

الموقع HTML وCSS وJavaScript بدون أي مكتبات. نزّل المشروع وشغّل داخل مجلده:

</div>

```sh
python -m http.server 4173 --bind 127.0.0.1
```

<div dir="rtl">

وبعدها افتح `http://localhost:4173`.

## حدود لازم تعرفها

- النتائج **تقديرية**، لأن GitHub ما ينشر شروط الشارات كاملة.
- ينحسب النشاط العام فقط، بدون المشاريع الخاصة.
- فحص **Quickdraw** يشوف أحدث 100 عنصر مقفول من الـ issues والـ PRs.
- GitHub يحدد عدد الطلبات بدون تسجيل دخول، فإذا فحصت كم حساب ورا بعض ممكن تنتظر دقيقة.

## المصادر

- البيانات من [GitHub REST API](https://docs.github.com/rest)
- أرقام المستويات من [github-profile-achievements](https://github.com/Schweinepriester/github-profile-achievements)

مشروع مستقل، ما له علاقة رسمية بـ GitHub. رسومات الملصقات مرسومة لهذا المشروع.

إذا أفادك، حط له نجمة ⭐

</div>
