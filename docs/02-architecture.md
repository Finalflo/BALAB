# BALAB — Architecture

> Statut : **VALIDÉE le 2026-12-20** (hébergement : GitHub Pages, repo public).
> Changement par rapport à la v1 : pas de compte Apple Developer, donc **web app installable (PWA)**
> plutôt qu'une app native.

## Contraintes
- 2 téléphones : un Android, un iPhone.
- Aucun backend à opérer, aucun abonnement (pas de compte Apple à 99 €/an).
- Synchronisation entre les deux téléphones.
- Intégrations : Google Agenda (2 comptes perso), Todoist Pro, WhatsApp.

## Pourquoi une PWA

Sans compte Apple payant, une app native installée sur l'iPhone expire au bout de 7 jours. Une
**Progressive Web App** évite ce problème :
- c'est un site statique qu'on ajoute à l'écran d'accueil, puis qui s'ouvre en plein écran comme une app ;
- **le même code** tourne sur iPhone (Safari) et Android (Chrome) ;
- pas de store, pas de validation, et les mises à jour sont instantanées ;
- l'hébergement est gratuit (GitHub Pages ou Cloudflare Pages). Ce n'est que du stockage de fichiers : aucun serveur à maintenir.

Ce qu'on perd : les widgets, les notifications poussées entre vous deux, et un peu de fluidité par rapport au natif. Pour un tableau de bord familial, c'est acceptable.

## Idée clé : Google et Todoist *sont* le backend

```
 ┌──────── iPhone (Safari) ────────┐      ┌──────── Android (Chrome) ───────┐
 │ BALAB PWA                       │      │ BALAB PWA                       │
 │  cache local IndexedDB (offline)│      │  cache local IndexedDB (offline)│
 └──────┬───────────────┬──────────┘      └──────┬───────────────┬──────────┘
        │  appels API directs depuis le navigateur (HTTPS + CORS)│
        ▼               ▼                        ▼               ▼
 ┌───────────────────────────────┐        ┌───────────────────────────┐
 │ Google Calendar API           │        │ Todoist API               │
 │ - agenda perso de Florent     │        │ - projet partagé Famille  │
 │ - agenda perso de Julie       │        │ - projet partagé Courses  │
 │ - tags enfants et logistique  │        │ - (Repas, Admin… en v2)   │
 │   dans les propriétés cachées │        └───────────────────────────┘
 │   des événements              │
 └───────────────────────────────┘        WhatsApp : Web Share API / liens wa.me
           Fichiers statiques servis par GitHub Pages (gratuit, aucun serveur à gérer)
```

### Vos deux agendas, sans agenda partagé

Vous vous invitez déjà l'un l'autre, et on garde ce fonctionnement :
- chaque téléphone se connecte avec **son** compte Google ;
- pour que BALAB affiche *tout* l'agenda de l'autre (et pas seulement les invitations), chacun **partage
  son agenda en lecture** avec l'autre une fois pour toutes, dans les réglages Google Agenda ;
- un événement créé dans BALAB va dans l'agenda de son créateur, avec l'autre parent invité s'il est concerné ;
- un événement où vous êtes tous les deux invités n'apparaît qu'une fois (dédoublonnage par identifiant).

### Où vit chaque donnée

| Donnée | Stockage |
|---|---|
| Événements | Agendas Google perso de Florent et de Julie |
| Enfants concernés, dépose/récupération | Propriétés cachées de l'événement Google (`extendedProperties`) |
| Semaine type de la logistique | Événements récurrents Google, avec leurs exceptions |
| Tâches | Projet Todoist partagé « Famille » |
| Courses | Projet Todoist partagé « Courses » (sections = rayons) |
| Fiches enfants, réglages (v2) | Fichier chiffré sur Google Drive, partagé entre vous deux |
| Cache et hors ligne | IndexedDB dans le navigateur |

## Stack proposée

| Couche | Choix |
|---|---|
| App | **React + TypeScript + Vite**, avec `vite-plugin-pwa` (service worker, manifeste, hors ligne) |
| UI | Composants mobiles légers, écrits pour le tactile, en mode clair et sombre |
| Données distantes | TanStack Query, avec cache persistant dans IndexedDB |
| Auth Google | Google Identity Services, connexion dans le navigateur sans secret serveur |
| Auth Todoist | Jeton API personnel, collé une fois et gardé sur le téléphone |
| Hébergement | GitHub Pages ou Cloudflare Pages, déploiement automatique depuis ce repo |
| Tests | Vitest (unitaires) et Playwright (parcours dans un navigateur mobile simulé) |

## Points d'attention

1. **Connexion Google depuis le navigateur** : sans serveur, Google donne un jeton valable 1 h.
   BALAB le renouvelle en silence tant que vous êtes connectés à Google dans le navigateur. Sur l'iPhone
   en mode PWA, il faudra peut-être de temps en temps toucher « Se reconnecter ». **À vérifier en premier**
   (spike technique).
2. **Projet Google Cloud** : on reste en mode « Test » avec vos deux adresses déclarées. C'est gratuit et
   sans vérification Google.
3. **Todoist depuis le navigateur** : il faut confirmer que l'API Todoist accepte les appels directs
   depuis une web app (CORS). **À vérifier dans le même spike.** Plan B : un micro-relais gratuit
   (Cloudflare Worker), sans base de données, qui ne fait que transmettre les appels.
4. **iPhone** : la PWA doit être **ajoutée à l'écran d'accueil**, ce qui la protège de l'effacement des
   données locales par Safari. Les données importantes ne sont de toute façon jamais seulement en local.
5. **Pas de notifications croisées** (« Julie a ajouté des courses ») : on s'appuie sur les notifications
   de Google Agenda et de Todoist, qui existent déjà.
6. **Synchronisation** : rafraîchie à l'ouverture et à intervalle régulier tant que l'app est affichée.
   Pas de temps réel strict, ce qui suffit pour ce besoin.
7. **Sécurité** : vos jetons restent sur vos téléphones. Le site public ne contient aucune donnée. Il faut
   que le repo GitHub soit public pour GitHub Pages gratuit, ou utiliser Cloudflare Pages avec un repo privé.

## Alternatives écartées

| Option | Raison |
|---|---|
| App native Expo + compte Apple | Refusé (99 €/an) |
| App native sur Android, PWA sur iPhone | Deux codes à maintenir, et Julie ou Florent aurait une version différente |
| Backend managé (Firebase, Supabase…) | Inutile tant que Google et Todoist suffisent ; à reconsidérer si les notifications croisées deviennent indispensables |

## Décisions prises (2026-12-20)
- [x] PWA avec Google Agenda et Todoist comme backend.
- [x] Hébergement : GitHub Pages (repo public, aucune donnée ni secret dans le repo).
- [x] Chacun partage son agenda Google en lecture avec l'autre.
- [x] Projets Todoist partagés : existent déjà (noms à confirmer lors du spike).
- [x] Spike technique avant les specs détaillées.
