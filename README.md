# ⚙️ OrbitChat — Backend API

A production-ready, real-time chat infrastructure built with **Node.js**, **Express**, **MongoDB**, and **Socket.io**. Handles stateful WebSocket events, rich relationship aggregation (one-on-one channels), JWT identity rotation, and cloud-backed media pipelines.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Runtime** | Node.js with ES Modules, Express v5+ |
| **Database** | MongoDB via Mongoose ODM |
| **Real-time** | Socket.io (Engine v4+) — persistent duplex event framing |
| **Auth** | JWT Access + Refresh Token rotation via HTTP-only cookies |
| **Validation** | Zod schema assertions |
| **Media** | Multer memory buffering → Cloudinary CDN |

---

## 🗺️ REST API Reference

All routes except registration and login are protected by a JWT extraction middleware layer.

---

### 🔑 Auth Routes — `/api/v1/auth`

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| `POST` | `/sign-up` | Register a new user profile | `multer.single("avatar")` |
| `POST` | `/login` | Create a new user session | Signs Access + Refresh tokens |
| `POST` | `/logout` | Destroy current cookie session | `verifyJWT` |
| `POST` | `/refreshToken` | Silently renew an expired access token | Handles refresh rotation |
| `GET` | `/isloggedin` | Verify JWT validity | `verifyJWT` |
| `POST` | `/changeAvatar` | Replace profile image in Cloudinary | `verifyJWT` + `multer` |

---

### 💬 Chat Routes — `/api/v1/chat`

> **Note:** Group chat endpoints are implemented on the backend and will be connected to the frontend in a future release.

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| `GET` | `/` | Fetch all chats for the current user | Aggregates full participant profiles |
| `GET` | `/users` | Search users by name | Regex match on query param |
| `GET` | `/users/:receiverId` | Resolve or create a 1-on-1 chat | `validateReceiverId` middleware |
| `POST` | `/group` | Create a new group chat | Validated against Zod schema |
| `GET` | `/group/:chatId` | Fetch group chat details | — |
| `PATCH` | `/group/:chatId` | Rename or update group metadata | — |
| `DELETE` | `/group/:chatId` | Delete a group chat | Cascades message removal |
| `POST` | `/group/:chatId/:participantId` | Add a participant to a group | — |
| `DELETE` | `/group/:chatId/:participantId` | Remove a participant from a group | — |
| `DELETE` | `/leave/group/:chatId` | Leave a group chat | — |
| `DELETE` | `/remove/:chatId` | Delete a one-on-one chat | — |

---

### ✉️ Message Routes — `/api/v1/message`

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| `GET` | `/:chatId` | Load message history for a chat room | Sorted by creation timestamp |
| `POST` | `/:chatId` | Send a new message | Triggers real-time Socket.io event |
| `DELETE` | `/:chatId/:messageId` | Hard-delete a specific message | Updates active user threads |

---

## 🔬 Engineering Spotlight: Document Population

When fetching user feeds, an unpopulated MongoDB document only returns raw ObjectId strings (`"6a3e5..."`). To deliver rich client metadata — avatars, usernames, email addresses — the controller performs runtime document inversion via Mongoose `.populate()`:

```js
// chat.controller.js
export const getAllChat = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    const chat = await Chat.find({
        participants: userId,
    }).populate("participants", "username email avatar"); // Expands IDs → full user objects

    res.status(200).json(
        new ApiResponse(201, chat, "All the chats of user fetched successfully")
    );
});
```

This translates raw database pointers into structured user records before they reach the React client, preventing empty-render bugs on participant list components.

---

## 🚀 Getting Started

### 1. Environment Configuration

Create a `.env` file in the project root:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.mongodb.net/orbitchat

ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=1d

REFRESH_TOKEN_SECRET=your_refresh_token_secret
REFRESH_TOKEN_EXPIRY=10d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start Development Server

```bash
npm run dev
```

The server starts at `http://localhost:5000` with active WebSocket and REST hooks.
