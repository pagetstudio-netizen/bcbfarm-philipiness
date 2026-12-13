# Déploiement RoboticsFund sur Plesk

## Réglages de l’application Node.js

Dans le dépôt Git configuré dans Plesk, choisir :

| Réglage Plesk | Valeur |
| --- | --- |
| Application root | Racine du dépôt, le dossier qui contient `package.json` |
| Document root | `dist/public` (relatif à l’application root) |
| Application startup file | `dist/index.cjs` (relatif à l’application root) |
| Node.js | Node 20.20 ou une version compatible plus récente |
| Mode | Production (`NODE_ENV=production`) |

Le serveur écoute sur `PORT` fourni par Plesk. Ne pas fixer le port dans le code.

## Première installation et mises à jour

1. Connecter le dépôt GitHub à Plesk et vérifier que la branche déployée est la bonne.
2. Dans l’interface Plesk, ouvrir **Node.js**, sélectionner une version Node 20 LTS compatible, puis cliquer sur **NPM Install**. Si l’installation échoue encore avec une erreur interne de npm et qu’aucun terminal n’est disponible, demander à l’hébergeur de vérifier/réparer npm et son cache pour l’utilisateur du domaine.
3. Avant chaque push contenant des changements d’application, exécuter localement :

   ```bash
   npm run check
   npm run build
   ```

4. Inclure le dossier `dist/` généré dans le commit : le serveur Plesk démarre `dist/index.cjs` et sert `dist/public`. Le bouton **Pull + Deploy Now** récupère ces fichiers; il ne remplace pas la compilation locale.
5. Dans Plesk, faire **Pull + Deploy Now**, puis **Restart** l’application Node.js.
6. Vérifier la page d’accueil, la connexion et les logs de l’application.

`npm start` lance également `NODE_ENV=production node dist/index.cjs`.

## Variables d’environnement Plesk

Les valeurs doivent être ajoutées dans les paramètres d’environnement Node.js de Plesk, jamais dans Git ni dans un fichier `.env` versionné.

### Nécessaires au démarrage

- `NODE_ENV=production`
- `SESSION_SECRET`
- `SUPABASE_DATABASE_URL` : connexion au projet Supabase utilisé par toute l'application, sur Replit comme sur Plesk.
- `PORT` est fourni par Plesk : ne pas le fixer manuellement.

Configurez les valeurs dans l’environnement Node.js de Plesk. Ne les mettez ni dans Git ni dans un fichier `.env` versionné.

### Accès administrateur

- `ADMIN_PHONE` : numéro du compte super-administrateur à gérer. En production, cette variable doit être configurée explicitement; aucun numéro de secours n'est utilisé.
- `ADMIN_PASSWORD` : nécessaire pour créer le premier administrateur et peut réinitialiser le mot de passe d'un compte déjà administrateur. Le démarrage ne promeut jamais un compte utilisateur existant.
- `ADMIN_PIN` : facultatif, pour configurer ou mettre à jour le code PIN administrateur.

Utilisez le téléphone correspondant au compte administrateur existant afin d’éviter de créer un autre compte par erreur.

### Selon les fonctions activées

- URL publique et callbacks : après activation du certificat SSL, définir `PUBLIC_APP_URL=https://bcbfarm.tapfort.com` (ne pas utiliser l’URL HTTP fournie pour les paiements).
- Telegram : `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- Claude Pay : `CLAUDE_PAY_API_BASE_URL`, `CLAUDE_PAY_MERCHANT_ID`, `CLAUDE_PAY_SECRET_KEY`, `CLAUDE_PAY_CALLBACK_IPS`, et `CLAUDE_PAY_WEBHOOK_BASE_URL` (ou `PUBLIC_APP_URL`)
- Paiements : transférer les clés et secrets des fournisseurs activés, notamment `ASHTECHPAY_API_KEY`, `ASHTECHPAY_USER_ID`, `ASHTECHPAY_WEBHOOK_SECRET`, `DRIMPAY_API_KEY`, `DRIMPAY_WEBHOOK_SECRET`, `INPAY_API_BASE_URL`, `INPAY_API_KEY_CI`, `INPAY_MERCHANT_ID_CI`, et pour chaque suffixe pays `BJ`, `TG`, `CI`, `BF`, `CM`, les variables `PPAYPROS_MCH_NO_<CODE>`, `PPAYPROS_APP_ID_<CODE>` et `PPAYPROS_PRIVATE_KEY_<CODE>`, `WESTPAY_MERCHANT_SLUG`, `WESTPAY_WEBHOOK_SECRET`, `WESTPAY_API_KEY_TG`, `WESTPAY_API_KEY_BJ`, `WESTPAY_API_KEY_BF`, `WESTPAY_API_KEY_CI`, `WESTPAY_API_KEY_SN`, `WESTPAY_API_KEY_ML`, `WESTPAY_API_KEY_CM`, `WESTPAY_API_KEY_CG`, `WESTPAY_API_KEY_CD`, `WESTPAY_API_KEY_GA`, `WESTPAY_API_KEY_GN`, `WESTPAY_API_KEY_NE`, `WESTPAY_API_KEY_KE`, `WESTPAY_API_KEY_GH`, `WESTPAY_API_KEY_NG`, `SENDAVAPAY_API_KEY` et `SENDAVAPAY_WEBHOOK_SECRET`. Chaque pays PPayPros doit avoir son propre trio marchand/app/clé privée. Les anciennes variables sans suffixe restent acceptées pour le Bénin uniquement. Pour WestPay, configurer les clés par pays seulement pour les pays où les retraits WestPay sont activés.

Routes à enregistrer chez les fournisseurs activés, avec le domaine HTTPS :

- WestPay webhook : `https://bcbfarm.tapfort.com/api/webhooks/westpay` ; retour navigateur WestPay : `https://bcbfarm.tapfort.com/api/westpay/callback` (ce retour n’est pas le webhook).
- DrimPay : `https://bcbfarm.tapfort.com/api/webhooks/drimpay`
- AshTechPay : `https://bcbfarm.tapfort.com/api/webhooks/ashtechpay`
- InPay : `https://bcbfarm.tapfort.com/api/webhooks/inpay`
- SendavaPay : `https://bcbfarm.tapfort.com/api/webhooks/sendavapay`
- PPayPros : `https://bcbfarm.tapfort.com/api/webhooks/ppaypros/payin` et `https://bcbfarm.tapfort.com/api/webhooks/ppaypros/payout`

Activer HTTPS dans Plesk avant de configurer ces URLs : certains fournisseurs rejettent les callbacks en HTTP.

## Base de données

Supabase est l'unique base de données de l'application, partagée par les déploiements Replit et Plesk. Plesk a son propre environnement d'exécution : configurez-y `SUPABASE_DATABASE_URL` avec la connexion au même projet Supabase. Il n'y a pas de seconde base Plesk à migrer.

Le certificat racine Supabase est copié automatiquement dans `dist/certs/` pendant `npm run build` et utilisé pour vérifier l'identité du serveur. Inclure ce dossier `dist/certs/` dans le push GitHub avec le reste de `dist/`; aucune variable de certificat supplémentaire n'est requise dans Plesk.

Plesk a son propre environnement : configurez-y les variables nécessaires, notamment `SUPABASE_DATABASE_URL`, `ADMIN_PHONE`, `ADMIN_PASSWORD` et `ADMIN_PIN` selon le mode de connexion souhaité. `ADMIN_PHONE` est obligatoire pour le provisionnement administrateur en production; si elle manque, les rôles existants restent inchangés et aucun numéro par défaut n'est promu. Ne jamais mettre les valeurs des variables secrètes dans Git ni dans un fichier `.env` versionné.
