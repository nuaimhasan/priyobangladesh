import JoditEditor from "jodit-react";
import { useEffect, useRef, useState } from "react";
import { AiFillDelete } from "react-icons/ai";
import ImageUploading from "react-images-uploading";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import BreadCrumb from "../../../Components/UI/BreadCrumb";
import joditConfig from "../../../Components/UI/joditConfig";
import { useGetAllCategoryQuery } from "../../../redux/category/categoryApi";
import { useCreateNewsMutation } from "../../../redux/news/newsApi";

export default function AddNews() {
  const navigate = useNavigate();
  const editor = useRef(null);
  const [logos, setLogos] = useState([]);
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState({});
  const [selectedCategory, setSelectedCategory] = useState({});
  const [subCategories, setSubCategories] = useState([]);

  const descriptionHasContent = (value) =>
    Boolean(
      value
        ?.replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .trim() || /<(img|iframe|video|audio)\b/i.test(value || "")
    );

  const clearError = (field) => {
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  useEffect(() => {
    setSubCategories(selectedCategory?.subCategories);
  }, [selectedCategory]);

  const { loggedUser } = useSelector((state) => state.user);
  const { data: categoryData } = useGetAllCategoryQuery();

  const [addNews, { isLoading }] = useCreateNewsMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const form = e.currentTarget;
    const title = form.elements.title.value.trim();
    const titleEN = form.elements.titleEN.value.trim();
    const category = form.elements.category.value;
    const validationErrors = {
      title: title ? "" : "Bangla title is required.",
      titleEN: titleEN ? "" : "English title is required.",
      category: category ? "" : "Please select a category.",
      details: descriptionHasContent(details)
        ? ""
        : "News description is required.",
    };
    setErrors(validationErrors);

    const firstInvalidField = Object.keys(validationErrors).find(
      (field) => validationErrors[field]
    );
    if (firstInvalidField) {
      if (firstInvalidField === "details") {
        editor.current?.container?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      } else {
        form.elements[firstInvalidField]?.focus();
      }
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("titleEN", titleEN);
    formData.append("category", category);
    formData.append("subCategory", form.elements.subCategory.value);
    formData.append("details", details);
    formData.append("isFeatured", String(form.elements.isFeatured.checked));
    if (logos.length > 0) {
      formData.append("image", logos[0].file);
    }
    formData.append("videoUrl", form.elements.videoUrl.value);
    formData.append("writer", loggedUser?.data?._id);

    const res = await addNews(formData);

    if (res?.data?.success) {
      Swal.fire("", "News Added Successfully", "success");
      navigate("/admin/news");
    } else {
      const message =
        res?.data?.message ||
        res?.error?.data?.message ||
        res?.error?.error ||
        "News could not be added. Please try again.";
      Swal.fire(
        "Unable to add news",
        /E11000|duplicate key/i.test(message)
          ? "A news item with this title already exists. Please use a different title."
          : message,
        "error"
      );
    }
  };

  return (
    <div>
      <div className="lg:hidden flex">
        <BreadCrumb maxSegmentsToShow={3} />
      </div>

      <div className="bg-white rounded-md shadow-lg">
        <div className="p-5">
          <h1 className="text-xl font-semibold">Add News</h1>

          <div className="py-5">
            <form onSubmit={handleSubmit} noValidate>
              <div className="flex flex-col gap-1 mb-2">
                <label htmlFor="title">
                  Title BN <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  id="title"
                  required
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? "title-error" : undefined}
                  onChange={(event) => {
                    if (event.target.value.trim()) clearError("title");
                  }}
                  placeholder="Enter Title"
                  className={`border px-3 py-2 rounded-md focus:outline-none focus:border-primary placeholder:text-sm ${
                    errors.title ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.title && (
                  <p id="title-error" className="text-sm text-red-600">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 mb-2">
                <label htmlFor="titleEN">
                  Title EN <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="titleEN"
                  id="titleEN"
                  required
                  aria-invalid={Boolean(errors.titleEN)}
                  aria-describedby={
                    errors.titleEN ? "titleEN-error" : undefined
                  }
                  onChange={(event) => {
                    if (event.target.value.trim()) clearError("titleEN");
                  }}
                  placeholder="Enter Title"
                  className={`border px-3 py-2 rounded-md focus:outline-none focus:border-primary placeholder:text-sm ${
                    errors.titleEN ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.titleEN && (
                  <p id="titleEN-error" className="text-sm text-red-600">
                    {errors.titleEN}
                  </p>
                )}
              </div>

              <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="category">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="category"
                    id="category"
                    required
                    value={selectedCategory?._id || ""}
                    aria-invalid={Boolean(errors.category)}
                    aria-describedby={
                      errors.category ? "category-error" : undefined
                    }
                    className={`rounded-md p-2 text-sm border ${
                      errors.category ? "border-red-500" : "border-gray-300"
                    }`}
                    onChange={(e) => {
                      setSelectedCategory(
                        e.target.value
                          ? JSON.parse(e.target.value)
                          : {}
                      );
                      if (e.target.value) clearError("category");
                    }}
                  >
                    <option value="">--Select Category--</option>
                    {categoryData?.data?.map((category) => (
                      <option
                        key={category?._id}
                        value={JSON.stringify(category)}
                      >
                        {category?.category}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p id="category-error" className="text-sm text-red-600">
                      {errors.category}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="subCategory">Sub Category</label>
                    <select
                      name="subCategory"
                      className="border rounded-md p-2 text-sm"
                    >
                      <option value="">--Select Sub Category--</option>
                      {subCategories?.map((category) => (
                        <option key={category?._id} value={category?._id}>
                          {category?.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <p className="mb-1">Image (Optional)</p>
                  <div className="sm:flex items-center gap-4">
                    <ImageUploading
                      value={logos}
                      onChange={(file) => setLogos(file)}
                      dataURLKey="data_url"
                    >
                      {({ onImageUpload, onImageRemove, dragProps }) => (
                        <div
                          className="border rounded border-dashed p-4 w-max flex items-center xl:flex-row flex-col gap-3"
                          {...dragProps}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              onClick={onImageUpload}
                              className="px-4 py-1.5 rounded-2xl text-white bg-secondary cursor-pointer text-sm"
                            >
                              Choose Image
                            </span>

                            <p className="text-neutral-content">or Drop here</p>
                          </div>

                          <div className={`${logos?.length > 0 && "mt-4"} `}>
                            {logos?.map((img, index) => (
                              <div key={index} className="image-item relative">
                                <img
                                  src={img["data_url"]}
                                  alt=""
                                  className="w-40"
                                />
                                <div
                                  onClick={() => onImageRemove(index)}
                                  className="w-7 h-7 bg-secondary rounded-full flex justify-center items-center text-white absolute top-0 right-0 cursor-pointer"
                                >
                                  <AiFillDelete />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </ImageUploading>
                  </div>
                </div>
              </div>

              <label className="mt-3 flex w-fit items-center gap-2">
                <input type="checkbox" name="isFeatured" />
                <span>Featured news</span>
              </label>

              <div className="mt-2 flex flex-col gap-1">
                <label htmlFor="videoUrl">
                  YouTube URL or embed code (Optional)
                </label>
                <input
                  type="text"
                  name="videoUrl"
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="border border-gray-300 px-3 py-2 rounded-md focus:outline-none focus:border-primary placeholder:text-sm"
                />
              </div>

              <div className="mt-2 flex flex-col gap-1">
                <p>
                  Description <span className="text-red-500">*</span>
                </p>
                <div
                  id="news-details"
                  className={`mt-px rounded ${
                    errors.details ? "ring-1 ring-red-500" : ""
                  }`}
                  aria-invalid={Boolean(errors.details)}
                  aria-describedby={
                    errors.details ? "details-error" : undefined
                  }
                >
                  <JoditEditor
                    ref={editor}
                    value={details}
                    onChange={(text) => {
                      setDetails(text);
                      if (descriptionHasContent(text)) clearError("details");
                    }}
                    config={joditConfig}
                  />
                </div>
                {errors.details && (
                  <p id="details-error" className="text-sm text-red-600">
                    {errors.details}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 mt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-primary text-white px-3 py-2 rounded-md uppercase"
                >
                  {isLoading ? "Loading..." : "Add News"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
