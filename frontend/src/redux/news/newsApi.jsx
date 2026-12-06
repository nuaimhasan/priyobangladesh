import { baseApi } from "../api/baseApi";

export const newsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createNews: builder.mutation({
      query: (formData) => ({
        url: `/news/add-news`,
        method: "POST",
        body: formData,
      }),
      invalidatesTags: ["news"],
    }),
    updateNews: builder.mutation({
      query: ({ id, formData }) => ({
        url: `/news/update-news/${id}`,
        method: "PATCH",
        body: formData,
      }),
      invalidatesTags: ["news"],
    }),
    deleteNews: builder.mutation({
      query: (newsId) => ({
        url: `/news/delete-news/${newsId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["news"],
    }),
    getAllNews: builder.query({
      query: (query) => ({
        url: `/news/all-news`,
        method: "GET",
        params: query,
      }),
      providesTags: ["news"],
    }),
    getFeaturedNews: builder.query({
      query: () => `/news/featured`,
      providesTags: ["news"],
    }),
    getNewsById: builder.query({
      query: (newsId) => `/news/${newsId}`,
      providesTags: ["news"],
    }),
    getNewsBySlug: builder.query({
      query: (slug) => `/news/newsBySlug/${slug}`,
      providesTags: ["news"],
    }),
    updateStatus: builder.mutation({
      query: (id) => ({
        url: `/news/status-change/${id}`,
        method: "PATCH",
      }),
      invalidatesTags: ["news"],
    }),
    updateFeaturedStatus: builder.mutation({
      query: ({ id, isFeatured }) => ({
        url: `/news/featured-status/${id}`,
        method: "PATCH",
        body: { isFeatured },
      }),
      invalidatesTags: ["news"],
    }),
    getNewsByWriter: builder.query({
      query: ({ writerId, query }) => ({
        url: `/news/writer/${writerId}`,
        method: "GET",
        params: query,
      }),
      providesTags: ["news"],
    }),
  }),
});

export const {
  useCreateNewsMutation,
  useUpdateNewsMutation,
  useDeleteNewsMutation,
  useGetAllNewsQuery,
  useGetFeaturedNewsQuery,
  useGetNewsByIdQuery,
  useGetNewsBySlugQuery,
  useUpdateStatusMutation,
  useUpdateFeaturedStatusMutation,
  useGetNewsByWriterQuery,
} = newsApi;
