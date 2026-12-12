// Discussion posts: { [questionId]: Post[] }, where a Post is
// { id, author, authorId, avatar, content, timestamp, parentId?, replyToAuthor?,
//   voters: { [userId]: 'up' | 'down' }, replies: Post[] }
// Authors always come from the signed-in user, never from the request body, and
// only the author (or an admin) can delete a post.

export const MAX_POST_LENGTH = 5000
// Drawings and pasted pictures are embedded as data URLs; they don't count toward
// the text limit but have their own cap
const MAX_POST_BYTES = 1.5 * 1024 * 1024
const EMBEDDED_IMAGE_RE = /\]\(data:([^;)]*);base64,[A-Za-z0-9+/=]+\)/g
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const POST_ID_RE = /^(sol|rep)-[a-z0-9-]{6,60}$/

const walk = (list, fn, parent = null) => {
  for (const post of list || []) {
    if (fn(post, parent)) return true
    if (walk(post.replies, fn, post)) return true
  }
  return false
}

export const findPost = (list, postId) => {
  let found = null
  walk(list, post => {
    if (String(post.id) === String(postId)) {
      found = post
      return true
    }
    return false
  })
  return found
}

// Upvote / downvote counts instead of who voted, plus (for a signed-in reader)
// myVote: their own 'up' | 'down' | null, so the buttons show it on any device
const toPublic = (post, userId = null) => {
  const { voters, ...rest } = post
  const votes = Object.values(voters || {})
  return {
    ...rest,
    upvotes: votes.filter(v => v === 'up').length,
    downvotes: votes.filter(v => v === 'down').length,
    ...(userId ? { myVote: voters?.[userId] || null } : {}),
    replies: (post.replies || []).map(r => toPublic(r, userId))
  }
}

export const publicDiscussions = (all, userId = null) => {
  const out = {}
  Object.entries(all || {}).forEach(([qid, list]) => {
    if (Array.isArray(list) && list.length) out[qid] = list.map(p => toPublic(p, userId))
  })
  return out
}

export const publicPost = toPublic

// Returns { post } or { error, status }
export const addPost = (all, questionId, user, body) => {
  const content = typeof body?.content === 'string' ? body.content.trim() : ''
  if (!content) return { error: 'Please write something first.', status: 400 }
  const embedded = [...content.matchAll(EMBEDDED_IMAGE_RE)]
  if (embedded.some(m => !ALLOWED_IMAGE_TYPES.includes(m[1]))) return { error: 'Only PNG, JPEG, WebP or GIF pictures can be attached.', status: 400 }
  const textOnly = content.replace(EMBEDDED_IMAGE_RE, '](image)')
  if (textOnly.length > MAX_POST_LENGTH) return { error: `Please keep the text under ${MAX_POST_LENGTH} characters.`, status: 400 }
  if (content.length > MAX_POST_BYTES) return { error: 'Your drawings and pictures are too large. Please remove some and try again.', status: 400 }

  const list = all[questionId] || (all[questionId] = [])
  const parentId = body?.parentId !== undefined && body?.parentId !== null ? String(body.parentId) : null
  const parent = parentId ? findPost(list, parentId) : null
  if (parentId && !parent) return { error: 'The comment you are replying to no longer exists.', status: 404 }

  // The client picks the id so it can show the post straight away; it only has
  // to look like one of ours and not be taken
  let id = typeof body?.id === 'string' && POST_ID_RE.test(body.id) ? body.id : null
  if (id && findPost(list, id)) return { error: 'Duplicate post.', status: 409 }
  if (!id) id = `${parent ? 'rep' : 'sol'}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  const post = {
    id,
    author: user.name || 'Aspirant',
    authorId: user.id,
    avatar: user.avatar || null,
    content,
    timestamp: Date.now(),
    voters: {},
    replies: []
  }
  if (parent) {
    post.parentId = String(parent.id)
    const replyTo = typeof body?.replyToAuthor === 'string' ? body.replyToAuthor.trim().slice(0, 60) : ''
    if (replyTo) post.replyToAuthor = replyTo
    parent.replies = [...(parent.replies || []), post]
  } else {
    list.push(post)
  }
  return { post }
}

// Removes the post and its replies. Returns { ok } or { error, status }
export const deletePost = (all, questionId, postId, user, isAdmin) => {
  const list = all[questionId]
  const post = list && findPost(list, postId)
  if (!post) return { error: 'Comment not found.', status: 404 }
  if (post.authorId !== user.id && !isAdmin) return { error: 'You can only delete your own comments.', status: 403 }

  const remove = (items) => (items || [])
    .filter(p => String(p.id) !== String(postId))
    .map(p => ({ ...p, replies: remove(p.replies) }))
  const next = remove(list)
  if (next.length) all[questionId] = next
  else delete all[questionId]
  return { ok: true }
}

// vote: 'up' | 'down' | null (clear). One vote per user per post.
export const votePost = (all, questionId, postId, userId, vote) => {
  if (vote !== 'up' && vote !== 'down' && vote !== null) return { error: 'Invalid vote.', status: 400 }
  const post = all[questionId] && findPost(all[questionId], postId)
  if (!post) return { error: 'Comment not found.', status: 404 }
  post.voters = { ...(post.voters || {}) }
  if (vote) post.voters[userId] = vote
  else delete post.voters[userId]
  return { post }
}

// One user's part in the discussions: what they posted, the upvotes those posts got,
// and replies other people made to them. postTimes feeds the activity streak.
export const userDiscussionStats = (all, userId) => {
  const stats = { solutionsPosted: 0, repliesPosted: 0, upvotesReceived: 0, repliesReceived: 0, postTimes: [] }
  Object.values(all || {}).forEach(list => walk(list, (post, parent) => {
    if (post.authorId === userId) {
      if (parent) stats.repliesPosted++
      else stats.solutionsPosted++
      stats.upvotesReceived += Object.values(post.voters || {}).filter(v => v === 'up').length
      if (post.timestamp) stats.postTimes.push(post.timestamp)
    } else if (parent && parent.authorId === userId) {
      stats.repliesReceived++
    }
    return false
  }))
  return stats
}

// --- CACHED INDEX ---
// userDiscussionStats walks every post on the site. Every signed-in request needs a
// user's stats (streaks, badges), so instead each question's contribution is worked
// out once and kept, and redone only for the question that changed.
//
// index.byQuestion: qid -> { summary: { posts, replies }, users: Map(userId -> partial stats) }
// index.userQuestions: userId -> Set(qid) where they have stats
// index.source is the stored object it was built from; if storage replaces it
// (re-read from disk, reloaded), the index is rebuilt.
let index = null

const emptyStats = () => ({ solutionsPosted: 0, repliesPosted: 0, upvotesReceived: 0, repliesReceived: 0, postTimes: [] })

// Same counting as userDiscussionStats, for every user at once
const questionEntry = (list) => {
  const users = new Map()
  const of = (id) => {
    if (!users.has(id)) users.set(id, emptyStats())
    return users.get(id)
  }
  walk(list, (post, parent) => {
    if (post.authorId !== undefined && post.authorId !== null) {
      const s = of(post.authorId)
      if (parent) s.repliesPosted++
      else s.solutionsPosted++
      s.upvotesReceived += Object.values(post.voters || {}).filter(v => v === 'up').length
      if (post.timestamp) s.postTimes.push(post.timestamp)
    }
    if (parent && parent.authorId !== undefined && parent.authorId !== null && parent.authorId !== post.authorId) {
      of(parent.authorId).repliesReceived++
    }
    return false
  })
  const posts = Array.isArray(list) ? list : []
  return { summary: { posts: posts.length, replies: posts.reduce((n, p) => n + (p.replies?.length || 0), 0) }, users }
}

const setQuestion = (qid, list) => {
  const old = index.byQuestion.get(qid)
  if (old) old.users.forEach((_, userId) => index.userQuestions.get(userId)?.delete(qid))
  if (!Array.isArray(list) || !list.length) {
    index.byQuestion.delete(qid)
    return
  }
  const entry = questionEntry(list)
  index.byQuestion.set(qid, entry)
  entry.users.forEach((_, userId) => {
    if (!index.userQuestions.has(userId)) index.userQuestions.set(userId, new Set())
    index.userQuestions.get(userId).add(qid)
  })
}

const ensureIndex = (all) => {
  if (index && index.source === all) return index
  index = { source: all, byQuestion: new Map(), userQuestions: new Map() }
  Object.entries(all || {}).forEach(([qid, list]) => setQuestion(qid, list))
  return index
}

// Call after saving one question's posts
export const reindexQuestion = (all, questionId) => {
  if (!index || index.source !== all) return ensureIndex(all)
  setQuestion(String(questionId), all[String(questionId)])
}

// Same result as userDiscussionStats(all, userId), from the index
export const cachedDiscussionStats = (all, userId) => {
  const idx = ensureIndex(all)
  const stats = emptyStats()
  idx.userQuestions.get(userId)?.forEach(qid => {
    const s = idx.byQuestion.get(qid)?.users.get(userId)
    if (!s) return
    stats.solutionsPosted += s.solutionsPosted
    stats.repliesPosted += s.repliesPosted
    stats.upvotesReceived += s.upvotesReceived
    stats.repliesReceived += s.repliesReceived
    stats.postTimes.push(...s.postTimes)
  })
  return stats
}

// { [questionId]: { posts, replies } } for every question with posts: top-level
// posts, and the direct replies to them (what the question lists show)
export const discussionSummary = (all) => {
  const idx = ensureIndex(all)
  const out = {}
  idx.byQuestion.forEach((entry, qid) => { out[qid] = entry.summary })
  return out
}
