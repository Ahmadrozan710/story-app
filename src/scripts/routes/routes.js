import HomePage from '../pages/home/home-page';
import AboutPage from '../pages/about/about-page';
import LoginPage from '../pages/login-page';
import RegisterPage from '../pages/register-page';
import AddStoryPage from '../pages/add-story-page';
import FavoritesPage from '../pages/favorites-page';

const routes = {
  '/': new HomePage(),
  '/about': new AboutPage(),
  '/login': new LoginPage(),
  '/register': new RegisterPage(),
  '/add-story': new AddStoryPage(),
  '/favorites': new FavoritesPage(), 
};

export default routes;