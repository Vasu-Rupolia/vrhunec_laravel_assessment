import { Link } from "react-router-dom";

const Header = () => {
    return (
        <header className="flex justify-between items-center text-white p-4 bg-[#ff7b47]">
            <div>Vrhunec Assessment</div>
            <nav className="flex gap-4">
                <Link to="/">Dashboard</Link>
                <Link to="/upload">Upload</Link>
            </nav>
        </header>
    )
}

export default Header;