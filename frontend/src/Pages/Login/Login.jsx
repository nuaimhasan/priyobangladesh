import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { useLoginMutation } from "../../redux/user/userApi";
import { toast } from "react-hot-toast";
import { LuEye, LuEyeOff } from "react-icons/lu";

export default function Login() {
  const { loggedUser } = useSelector((store) => store.user);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname
    ? location.state.from.pathname
    : loggedUser?.data?.role === "admin"
    ? "/admin"
    : "/writer";

  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const [login, { isLoading, isError }] = useLoginMutation();

  useEffect(() => {
    if (loggedUser?.success && !isError) {
      navigate(from, { replace: true });
    }
  }, [navigate, loggedUser, isError, from]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const form = e.target;
    const userName = form.userName.value;
    const password = form.password.value;

    const info = {
      userName,
      password,
    };

    const res = await login(info);

    if (res?.error) {
      const message =
        res.error.data?.error || res.error.data?.message || res.error.error;
      setError(
        typeof message === "string" ? message : "Unable to log in. Please try again."
      );
    } else {
      setError(null);
    }

    if (res?.data?.success) {
      navigate(from, { replace: true });
      toast.success("Login Success");
      form.reset();
    }
  };

  return (
    <div className="flex items-center justify-center w-full min-h-[90vh] px-5">
      <div className="md:w-96 w-full">
        <div className="bg-white p-4 rounded-md">
          <h1 className="text-2xl font-bold text-center">Login</h1>
          <form onSubmit={handleLogin} className="flex flex-col gap-y-3 mt-5">
            <input
              type="text"
              name="userName"
              className="border border-gray-300 rounded-md p-2"
              placeholder="Username"
            />
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="border border-gray-300 rounded-md p-2 pr-16 w-full"
                placeholder="Password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-600"
              >
                {showPassword ? (
                  <LuEyeOff aria-hidden="true" size={18} />
                ) : (
                  <LuEye aria-hidden="true" size={18} />
                )}
              </button>
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={isLoading && "disabled"}
              className="bg-primary text-white py-2 rounded-md"
            >
              {isLoading ? "Loading..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
