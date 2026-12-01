
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import type { RootState } from '../../store/store'
import type { ApiPost, Post, PostForm, User } from '../../types'

interface PostsState {
  posts: Post[]
  likedPostIds: Array<number | string>
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null | undefined
  detailStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  detailError: string | null | undefined
}

const LIKES_KEY = 'devdiary-liked-post-ids'

// Read liked post IDs from localStorage
const readLikedIds = (): Array<number | string> => {
  try {
    return JSON.parse(localStorage.getItem(LIKES_KEY) || '[]') as Array<number | string>
  } catch {
    return []
  }
}

// Get author name using user details
const getAuthorName = (user?: User) => {
  if (!user) return 'Unknown author'

  return [user.firstName, user.lastName]
    .filter(Boolean)
    .join(' ') || user.username || 'Unknown author'
}

// Convert API post into our app format
const normalizePost = (post: ApiPost, users: User[] = []): Post => {
  const user = users.find(
    (item) => String(item.id) === String(post.userId)
  )

  const author = post.author || getAuthorName(user)

  return {
    ...post,
    title: post.title || '',
    body: post.body || '',
    summary: post.summary || (post.body || '').slice(0, 100),
    tags: Array.isArray(post.tags) ? post.tags : [],
    author,
    authorPhoto: post.authorPhoto || user?.image || '',
    initials: post.initials || author
      .split(' ')
      .map((word) => word[0])
      .join('')
      .slice(0, 2),
    date: post.date || 'DummyJSON post',
    likes: post.likes ?? post.reactions?.likes ?? 0,
    liked: Boolean(post.liked),
  }
}

// Fetch JSON helper
const fetchJson = async <T>(url: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(url, options)

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`)
  }

  return response.json() as Promise<T>
}

// Fetch all posts
export const fetchPosts = createAsyncThunk<Post[], void, { state: RootState; rejectValue: string }>(
  'posts/fetchPosts',
  async (_, { getState, rejectWithValue }) => {
    try {
      const data = await fetchJson<{ posts: ApiPost[] }>(
        'https://dummyjson.com/posts?limit=12'
      )

      const users = getState().users.users

      return data.posts.map((post) =>
        normalizePost(post, users)
      )
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : String(error))
    }
  }
)

// Fetch individual post
export const fetchPostById = createAsyncThunk<Post, string | undefined, { state: RootState; rejectValue: string }>(
  'posts/fetchPostById',
  async (id, { getState, rejectWithValue }) => {
    try {
      const post = await fetchJson<ApiPost>(
        `https://dummyjson.com/posts/${id}`
      )

      return normalizePost(post, getState().users.users)
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : String(error))
    }
  }
)

// Add new post
export const addPost = createAsyncThunk<Post, PostForm, { state: RootState; rejectValue: string }>(
  'posts/addPost',
  async (form, { getState, rejectWithValue }) => {
    try {
      const response = await fetchJson<ApiPost>(
        'https://dummyjson.com/posts/add',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: form.title,
            body: form.content,
            summary: form.summary,
            tags: form.tags,
            userId: Number(form.userId),
          }),
        }
      )

      const users = getState().users.users

      const user = users.find(
        (item) => String(item.id) === String(form.userId)
      )

      const author = getAuthorName(user)

      return normalizePost({
        ...response,
        ...form,
        id: response.id,
        userId: Number(form.userId),
        title: form.title,
        body: form.content,
        author,
        authorPhoto: user?.image || '',
        initials: author
          .split(' ')
          .map((word) => word[0])
          .join('')
          .slice(0, 2),
        date: new Date().toLocaleDateString('en-GB'),
        likes: 0,
        liked: false,
      }, users)

    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : String(error))
    }
  }
)

// Initial state
const initialState: PostsState = {
  posts: [],
  likedPostIds: readLikedIds(),
  status: 'idle',
  error: null,
  detailStatus: 'idle',
  detailError: null,
}

// Posts slice
const postsSlice = createSlice({
  name: 'posts',
  initialState,

  reducers: {
    toggleLike(state, action) {
      const id = action.payload

      const post = state.posts.find(
        (item) => String(item.id) === String(id)
      )

      if (!post) return

      post.liked = !post.liked

      post.likes = Math.max(
        0,
        (post.likes || 0) + (post.liked ? 1 : -1)
      )

      state.likedPostIds = post.liked
        ? [...state.likedPostIds.filter(
            (item) => String(item) !== String(id)
          ), id]
        : state.likedPostIds.filter(
            (item) => String(item) !== String(id)
          )

      try {
        localStorage.setItem(
          LIKES_KEY,
          JSON.stringify(state.likedPostIds)
        )
      } catch {
        // localStorage may be unavailable
      }
    },
  },

  extraReducers: (builder) => {
    builder

      // Fetch posts
      .addCase(fetchPosts.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })

      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.status = 'succeeded'

        state.posts = action.payload.map((post) => {
          const liked = state.likedPostIds.some(
            (id) => String(id) === String(post.id)
          )

          return {
            ...post,
            liked,
            likes: post.likes + (liked ? 1 : 0),
          }
        })
      })

      .addCase(fetchPosts.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })

      // Fetch individual post
      .addCase(fetchPostById.pending, (state) => {
        state.detailStatus = 'loading'
        state.detailError = null
      })

      .addCase(fetchPostById.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded'

        const index = state.posts.findIndex(
          (post) => String(post.id) === String(action.payload.id)
        )

        if (index >= 0) {
          state.posts[index] = {
            ...state.posts[index],
            ...action.payload,
          }
        } else {
          state.posts.push(action.payload)
        }
      })

      .addCase(fetchPostById.rejected, (state, action) => {
        state.detailStatus = 'failed'
        state.detailError = action.payload || action.error.message
      })

      // Add post
      .addCase(addPost.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })

      .addCase(addPost.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.posts.unshift(action.payload)
      })

      .addCase(addPost.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })
  },
})

// Actions
export const { toggleLike } = postsSlice.actions

// Selectors
export const selectAllPosts = (state: RootState) => state.posts.posts

export const selectPostsByTag = (tag: string) =>
  createSelector(
    [selectAllPosts],
    (posts) =>
      posts.filter((post) =>
        post.tags?.some(
          (item) => item.toLowerCase() === String(tag).toLowerCase()
        )
      )
  )

export const selectPopularTags = createSelector(
  [selectAllPosts],
  (posts) =>
    [...new Set(posts.flatMap((post) => post.tags || []).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b))
      .slice(0, 12)
)

export const selectTagList = createSelector(
  [selectAllPosts],
  (posts) =>
    [...new Set(posts.flatMap((post) => post.tags || []).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b))
)

export const selectTopAuthors = createSelector(
  [selectAllPosts, (state: RootState) => state.users.users],
  (posts, users) => {
    const counts = posts.reduce<Record<string, number>>((result, post) => {
      const id = String(post.userId)
      result[id] = (result[id] || 0) + 1
      return result
    }, {})

    return Object.entries(counts)
      .map(([id, count]) => {
        const user = users.find(
          (item) => String(item.id) === String(id)
        )

        return user
          ? {
              id,
              name: getAuthorName(user),
              image: user.image,
              posts: count,
            }
          : null
      })
      .filter((author): author is Exclude<typeof author, null> => author !== null)
      .sort((a, b) => b.posts - a.posts)
      .slice(0, 3)
  }
)

export default postsSlice.reducer
