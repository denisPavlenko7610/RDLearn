"""The window system of Matplotlib in a lesson: plt.show() turns the figures into pictures under the program."""

from matplotlib.backend_bases import FigureManagerBase
from matplotlib.backends.backend_agg import FigureCanvasAgg

from lesson_data import keep_charts


class FigureManager(FigureManagerBase):
    @classmethod
    def pyplot_show(cls, *, block=None):
        keep_charts()


class FigureCanvas(FigureCanvasAgg):
    manager_class = FigureManager
