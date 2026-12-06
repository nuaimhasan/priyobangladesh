import JoditEditor from "jodit-react";
import { useEffect, useRef, useState } from "react";
import { AiFillDelete } from "react-icons/ai";
import ImageUploading from "react-images-uploading";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import BreadCrumb from "../../../Components/UI/BreadCrumb";
import joditConfig from "../../../Components/UI/joditConfig";
import { useGetAllCategoryQuery } from "../../../redux/category/categoryApi";
import { useCreateNewsMutation } from "../../../redux/news/newsApi";
import toast from "react-hot-toast";

export default function AddNews() {
  const navigate = useNavigate();
  const editor = useRef(null);
  const [logos, setLogos] = useState([]);
  const [details, setDetails] = useState("");
  const [selectedCategory, setSelectedCategory] = useState({});
  const [subCategories, setSubCategories] = useState([]);

  useEffect(() => {
    setSubCategories(selectedCategory?.subCategories);
  }, [selectedCategory]);

  const { loggedUser } = useSelector((state) => state.user);
  const { data: categoryData } = useGetAllCategoryQuery();

  const [addNews, { isLoading }] = useCreateNewsMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (details === "") {
      alert("Please enter description");
      return;
    }

    const formData = new FormData();
    formData.append("title", e.target.title.value.trim());
    formData.append("titleEN", e.target.titleEN.value.trim());
    formData.append("category", selectedCategory?._id);
    formData.append("subCategory", e.target.subCategory.value);
    formData.append("details", details);
    if (logos.length > 0) {
      formData.append("image", logos[0].file);
    }
    formData.append("videoUrl", e.target.videoUrl.value);
    formData.append("writer", loggedUser?.data?._id);

    let res = await addNews(formData);

    if (res?.data?.success) {
      toast.success(res?.data?.message);
      navigate("/writer/news");
    } else {
      toast.error(res?.data?.message || "Failed to add news");
      console.log(res);
    }
  };

  return (
    <div>
      <div className="lg:hidden flex">
        <BreadCrumb maxSegmentsToShow={3} />
      </div>

      <div className="bg-white rounded-md shadow-lg p-5">
        <h1 className="text-xl font-semibold">Add News</h1>

        <div className="py-5">
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1 mb-2">
              <label htmlFor="title">Title BN</label>
              <input
                type="text"
                name="title"
                id="title"
                required
                placeholder="Enter Title"
                className="border border-gray-300 px-3 py-2 rounded-md focus:outline-none focus:border-primary placeholder:text-sm"
              />
            </div>

            <div className="flex flex-col gap-1 mb-2">
              <label htmlFor="titleEN">Title EN</label>
              <input
                type="text"
                name="titleEN"
                id="titleEN"
                required
                placeholder="Enter English Title"
                className="border border-gray-300 px-3 py-2 rounded-md focus:outline-none focus:border-primary placeholder:text-sm"
              />
            </div>

            <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="category">Category</label>
                <select
                  name="category"
                  className="border rounded-md p-2 text-sm"
                  onChange={(e) =>
                    setSelectedCategory(JSON.parse(e.target.value))
                  }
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
              <p>Description</p>
              <div className="mt-px">
                <JoditEditor
                  ref={editor}
                  value={details}
                  onChange={(text) => setDetails(text)}
                  config={joditConfig}
                />
              </div>
            </div>

            <div className="flex gap-1 mt-2">
              <Link
                to="/writer/news"
                className="bg-gray-500 text-base-100 rounded px-4 py-2"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={isLoading && "disabled"}
                className="bg-primary text-white px-3 py-2 rounded-md uppercase"
              >
                {isLoading ? "Loading..." : "Add News"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
