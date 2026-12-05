import { baseApi } from "../api/baseApi";

export const shortsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getShorts: builder.query({
      query: () => "/shorts",
      providesTags: ["shorts"],
    }),
    createShort: builder.mutation({
      query: (body) => ({
        url: "/shorts",
        method: "POST",
        body,
      }),
      invalidatesTags: ["shorts"],
    }),
    updateShort: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/shorts/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["shorts"],
    }),
    deleteShort: builder.mutation({
      query: (id) => ({
        url: `/shorts/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["shorts"],
    }),
  }),
});

export const {
  useGetShortsQuery,
  useCreateShortMutation,
  useUpdateShortMutation,
  useDeleteShortMutation,
} = shortsApi;
