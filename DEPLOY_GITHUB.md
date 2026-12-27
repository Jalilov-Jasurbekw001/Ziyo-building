# GitHub'ga joylash

Repo: https://github.com/Jalilov-Jasurbekw001/Ziyo-building

ZIP ni oching, VS Code orqali `ziyo-building` papkasini oching, Terminal → New Terminal (Git Bash yoki PowerShell):

```bash
git init
git add .
git commit -m "Ziyo Building v3 - Supabase admin CMS"
git branch -M main
git remote add origin https://github.com/Jalilov-Jasurbekw001/Ziyo-building.git
git push -u origin main
```

GitHub login so‘rasa, brauzer orqali o‘z hisobingizni tasdiqlang. Parol/tokenni chatga yubormang. Repo allaqachon boshlang‘ich commit bilan to‘ldirilgan bo‘lsa, pushni majburlab (force) yubormang — avval mavjud repo tarixini tekshiring.

`.gitignore` node_modules, dist, .env.local, .env va lokal demo bazasini avtomatik chiqaradi. Public repoga kompilyatsiya qilingan source va ommaviy sayt assetlari joylanadi; hech qanday maxfiy kalit kiritilmaydi.

Supabase ulash tartibi README.md faylida.
