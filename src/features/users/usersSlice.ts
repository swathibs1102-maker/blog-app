
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import type { RootState } from '../../store/store'
import type { User } from '../../types'

interface UsersState {
  users: User[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null | undefined
}

export const fetchUsers = createAsyncThunk<User[], void, { rejectValue: string }>(
  'users/fetchUsers',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch(
        'https://dummyjson.com/users?limit=0&select=id,firstName,lastName,image,username'
      )

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`)
      }

      const data = await response.json() as { users: User[] }
      return data.users
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : String(error))
    }
  }
)

const usersSlice = createSlice({
  name: 'users',

  initialState: {
    users: [],
    status: 'idle',
    error: null,
  } as UsersState,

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

export const selectAllUsers = (state: RootState) => state.users.users

export const selectAuthorById = (id: number | string | undefined) =>
  createSelector(
    [selectAllUsers],
    (users) =>
      users.find((user) => String(user.id) === String(id)) || null
  )

export default usersSlice.reducer
