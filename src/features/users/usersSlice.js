
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'

export const fetchUsers = createAsyncThunk(
  'users/fetchUsers',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch(
        'https://dummyjson.com/users?limit=0&select=id,firstName,lastName,image,username'
      )

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`)
      }

      const data = await response.json()
      return data.users
    } catch (error) {
      return rejectWithValue(error.message)
    }
  }
)

const usersSlice = createSlice({
  name: 'users',

  initialState: {
    users: [],
    status: 'idle',
    error: null,
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })

      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.users = action.payload
      })

      .addCase(fetchUsers.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })
  },
})

export const selectAllUsers = (state) => state.users.users

export const selectAuthorById = (id) =>
  createSelector(
    [selectAllUsers],
    (users) =>
      users.find((user) => String(user.id) === String(id)) || null
  )

export default usersSlice.reducer
